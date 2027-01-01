/**
 * Local-first supervisor for bounded, replayable proposal cycles.
 * Host adapters are trusted; event payloads and model proposals are data, not authority.
 * This core does not execute tools or run a background service.
 */
import { mkdir, readFile, rename, open, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const SCHEMA='nexus.supervisor.v1';
const validId=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value);
function jsonCopy(value,maxBytes=64*1024){
 const text=JSON.stringify(value);
 if(typeof text!=='string'||Buffer.byteLength(text)>maxBytes)throw new TypeError('Invalid or oversized JSON data');
 return JSON.parse(text);
}
function integer(value,min,max,label){if(!Number.isSafeInteger(value)||value<min||value>max)throw new TypeError('Invalid '+label);return value;}
export function createSupervisorCheckpointStore(path){
 if(typeof path!=='string'||!path)throw new TypeError('Checkpoint path required');
 return Object.freeze({
  async load(){try{return JSON.parse(await readFile(path,'utf8'));}catch(error){if(error.code==='ENOENT')return null;throw error;}},
  async save(state){
   await mkdir(dirname(path),{recursive:true,mode:0o700});
   const temporary=path+'.'+randomUUID()+'.tmp';let handle;
   try{handle=await open(temporary,'wx',0o600);await handle.writeFile(JSON.stringify(state)+'\n');await handle.sync();await handle.close();handle=null;await rename(temporary,path);}
   finally{await handle?.close();await rm(temporary,{force:true});}
  }
 });
}
export async function createContinuousSupervisor({agentId,store,authorize,hydrate=async event=>({event}),propose,clock=Date.now,maxQueue=128,maxReceipts=4096,maxAttempts=3,retryDelayMs=1000}={}){
 if(!validId(agentId)||typeof store?.load!=='function'||typeof store?.save!=='function'||typeof authorize!=='function'||typeof hydrate!=='function'||typeof propose!=='function')throw new TypeError('Host-owned identity, store, authorization, hydration and proposal adapters required');
 integer(maxQueue,1,1024,'queue size');integer(maxReceipts,1,100000,'receipt limit');integer(maxAttempts,1,10,'retry count');integer(retryDelayMs,1,3600000,'retry delay');
 let state=await store.load();
 if(state===null){state={schema:SCHEMA,agentId,revision:0,paused:false,pending:[],receipts:[]};await store.save(state);}
 if(state?.schema!==SCHEMA||state.agentId!==agentId||!Array.isArray(state.pending)||!Array.isArray(state.receipts)||!Number.isSafeInteger(state.revision)||state.pending.length>maxQueue||state.pending.length+state.receipts.length>maxReceipts)throw new Error('Invalid or incompatible supervisor checkpoint');
 let tail=Promise.resolve();
 const serial=fn=>{const next=tail.then(fn);tail=next.catch(()=>{});return next;};
 const now=()=>integer(clock(),0,Number.MAX_SAFE_INTEGER,'clock');
 const persist=async next=>{next.revision=state.revision+1;await store.save(next);state=next;};
 const finish=(next,event,status,at,proposal=null)=>{next.pending=next.pending.filter(x=>x.key!==event.key);next.receipts.push({key:event.key,sourceId:event.sourceId,eventId:event.eventId,objectiveId:event.objectiveId,status,at,attempts:event.attempts,proposal});};
 return Object.freeze({
  snapshot:()=>jsonCopy(state,128*1024*1024),
  enqueue:event=>serial(async()=>{
   if(!validId(event?.sourceId)||!validId(event?.eventId)||!validId(event?.objectiveId))throw new TypeError('Stable source, event and objective IDs required');
   const key=JSON.stringify([event.sourceId,event.eventId]);
   if(state.pending.some(x=>x.key===key)||state.receipts.some(x=>x.key===key))return {status:'DUPLICATE'};
   if(state.pending.length>=maxQueue||state.pending.length+state.receipts.length>=maxReceipts)return {status:'BACKPRESSURE'};
   const at=now(),expiresAt=integer(event.expiresAt,at+1,Number.MAX_SAFE_INTEGER,'event expiration');
   const next=structuredClone(state);
   next.pending.push({schema:'nexus.supervisor.event.v1',key,sourceId:event.sourceId,eventId:event.eventId,objectiveId:event.objectiveId,priority:integer(event.priority??0,0,100,'priority'),receivedAt:at,expiresAt,availableAt:at,attempts:0,payload:jsonCopy(event.payload??null)});
   await persist(next);return {status:'QUEUED',key};
  }),
  pause:()=>serial(async()=>{if(!state.paused)await persist({...structuredClone(state),paused:true});return {status:'PAUSED'};}),
  resume:()=>serial(async()=>{if(state.paused)await persist({...structuredClone(state),paused:false});return {status:'IDLE'};}),
  runNext:()=>serial(async()=>{
   if(state.paused)return {status:'PAUSED'};
   const at=now(),next=structuredClone(state);
   const item=next.pending.filter(x=>x.availableAt<=at||x.expiresAt<=at).sort((a,b)=>b.priority-a.priority||a.receivedAt-b.receivedAt||a.key.localeCompare(b.key))[0];
   if(!item)return {status:'IDLE',nextAt:next.pending.length?Math.min(...next.pending.map(x=>Math.min(x.availableAt,x.expiresAt))):null};
   if(item.expiresAt<=at){finish(next,item,'EXPIRED',at);await persist(next);return {status:'EXPIRED',key:item.key};}
   item.attempts++;
   let status,proposal=null;
   try{
    const grant=()=>authorize({agentId,objectiveId:item.objectiveId,event:jsonCopy(item)});
    if(await grant()!==true)status='DENIED';
    else {
     const context=jsonCopy(await hydrate(jsonCopy(item)),256*1024);
     if(now()>=item.expiresAt)status='EXPIRED';
     else if(await grant()!==true)status='DENIED';
     else{
      proposal=jsonCopy(await propose({schema:'nexus.supervisor.hydration.v1',agentId,objectiveId:item.objectiveId,cycleId:item.key,checkpointRevision:state.revision,context}),64*1024);
      status=now()>=item.expiresAt?'EXPIRED':'PROPOSED';
     }
    }
   }catch{
    status=item.attempts>=maxAttempts?'BLOCKED':'RETRY';
   }
   if(status==='RETRY')item.availableAt=now()+retryDelayMs*2**(item.attempts-1);
   else finish(next,item,status,now(),status==='PROPOSED'?proposal:null);
   // Persistence failures are not provider failures and cannot append duplicate receipts.
   await persist(next);return {status,key:item.key};
  })
 });
}
