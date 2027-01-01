import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,rm,stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createContinuousSupervisor,createSupervisorCheckpointStore } from '../src/continuous-supervisor.mjs';
const event=(id,extra={})=>({sourceId:'host',eventId:id,objectiveId:'audit',expiresAt:10000,payload:{message:id},...extra});
async function setup(run){
 const dir=await mkdtemp(join(tmpdir(),'nexus-supervisor-'));
 try{const path=join(dir,'checkpoint.json');const store=createSupervisorCheckpointStore(path);let time=1,granted=true,fail=false,calls=0;
 const make=opts=>createContinuousSupervisor({agentId:'siren',store,clock:()=>time,authorize:()=>granted,propose:async({context})=>{calls++;if(fail)throw Error('private error');return {summary:context.event.payload.message};},retryDelayMs:10,...opts});
 await run({make,store,path,time:t=>time=t,grant:v=>granted=v,fail:v=>fail=v,calls:()=>calls});
 }finally{await rm(dir,{recursive:true,force:true});}
}
test('proposal supervisor survives restart, deduplicates and persists explicit pause',()=>setup(async t=>{
 let s=await t.make();assert.equal((await s.enqueue(event('a'))).status,'QUEUED');await s.pause();
 s=await t.make();assert.equal((await s.runNext()).status,'PAUSED');await s.resume();
 assert.equal((await s.runNext()).status,'PROPOSED');assert.equal(t.calls(),1);
 s=await t.make();assert.equal((await s.enqueue(event('a'))).status,'DUPLICATE');assert.equal((await s.runNext()).status,'IDLE');
 assert.equal(s.snapshot().receipts[0].proposal.summary,'a');assert.equal((await stat(t.path)).mode&0o777,0o600);
}));
test('priority, backpressure, expiration, and revocation fail closed',()=>setup(async t=>{
 const s=await t.make({maxQueue:2});await s.enqueue(event('low'));await s.enqueue(event('high',{priority:100,expiresAt:50}));
 assert.equal((await s.enqueue(event('other'))).status,'BACKPRESSURE');t.time(60);assert.equal((await s.runNext()).status,'EXPIRED');t.grant(false);assert.equal((await s.runNext()).status,'DENIED');assert.equal(t.calls(),0);
}));
test('retry timing is bounded and no raw exception is persisted',()=>setup(async t=>{
 const s=await t.make({maxAttempts:2});await s.enqueue(event('a'));t.fail(true);
 assert.equal((await s.runNext()).status,'RETRY');assert.deepEqual(await s.runNext(),{status:'IDLE',nextAt:11});t.time(11);assert.equal((await s.runNext()).status,'BLOCKED');assert.equal(s.snapshot().receipts[0].attempts,2);assert.doesNotMatch(JSON.stringify(s.snapshot()),/private error/);
}));
