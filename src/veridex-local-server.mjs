import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createVeridexAnalyzer } from './veridex-analyzers.mjs';
import { classifyMediaFile } from './veridex-media.mjs';
import veridexReceiptHandler, { MAX_RECEIPT_BODY_BYTES } from './veridex-receipt-handler.mjs';
const ROOT=fileURLToPath(new URL('..',import.meta.url)),MAX=100*1024*1024;
const STATIC=new Map([['/','index.html'],['/index.html','index.html'],['/veridex.css','veridex.css'],['/veridex.mjs','veridex.mjs'],['/src/veridex-media.mjs','src/veridex-media.mjs'],['/src/veridex.mjs','src/veridex.mjs'],['/src/evidence.mjs','src/evidence.mjs'],['/src/state.mjs','src/state.mjs'],['/veridex/','index.html'],['/veridex','index.html']]);
const TYPES={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8'};
function json(res,status,value){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(value));}
async function readBody(req,limit=MAX){
 const oversized=()=>Object.assign(new Error(limit===MAX_RECEIPT_BODY_BYTES?'Request exceeds the 128 KB limit.':'Evidence exceeds 100 MB.'),{status:413});
 if(Number(req.headers['content-length'])>limit){req.resume();throw oversized();}
 const chunks=[];let size=0;
 for await(const chunk of req.iterator({destroyOnReturn:false})){
  size+=chunk.length;if(size>limit){req.resume();throw oversized();}chunks.push(chunk);
 }
 return Buffer.concat(chunks);
}
export function createVeridexLocalServer({host='127.0.0.1',port=4319,analyzer=null}={}){
 if(!['127.0.0.1','::1','localhost'].includes(host))throw new TypeError('Veridex local service must bind to loopback only.');
 const hosted=process.env.VERIDEX_ANALYZER_PROVIDER==='openai-compatible'&&process.env.VERIDEX_HOSTED_ENABLED==='true';
 const engine=analyzer||createVeridexAnalyzer({provider:hosted?'openai-compatible':'ollama',hostedEnabled:hosted,localOptions:{endpoint:process.env.VERIDEX_OLLAMA_ENDPOINT||'http://127.0.0.1:11434'},hostedOptions:{endpoint:process.env.VERIDEX_HOSTED_ENDPOINT||'https://api.openai.com/v1'}});
 const server=createServer(async(req,res)=>{
  res.setHeader('content-security-policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  res.setHeader('referrer-policy','no-referrer');res.setHeader('x-content-type-options','nosniff');res.setHeader('cache-control','no-store');
  const authority=String(req.headers.host||'').toLowerCase();
  const match=/^(127\.0\.0\.1|localhost|\[::1\])(?::(\d+))?$/.exec(authority);
  const actualPort=server.address()?.port??port;
  if(!match||Number(match[2]||80)!==actualPort)return json(res,403,{error:'Loopback host only.'});
  const origin=req.headers.origin;if(origin&&origin!==new URL('http://'+authority).origin)return json(res,403,{error:'Cross-origin request rejected.'});
  const url=new URL(req.url||'/', 'http://127.0.0.1');
  if(url.pathname==='/api/veridex'){
   if(req.method==='GET')return await veridexReceiptHandler(req,res);
   if(req.method!=='POST')return json(res,405,{error:'Method not allowed.'});
   if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')return json(res,415,{error:'Content-Type must be application/json.'});
   try{const raw=await readBody(req,MAX_RECEIPT_BODY_BYTES);req.body=JSON.parse(raw.toString('utf8'));return await veridexReceiptHandler(req,res);}catch(error){return json(res,error.status||400,{error:error.message||'Invalid receipt request.'});}
  }
  if(req.method==='GET'&&url.pathname==='/api/analyzer-status'){
   let available=false,models=[];if(engine.provider==='ollama')try{const r=await fetch((process.env.VERIDEX_OLLAMA_ENDPOINT||'http://127.0.0.1:11434').replace(/\/+$/,'')+'/api/tags',{signal:AbortSignal.timeout(2500)});if(r.ok){const data=await r.json();available=true;models=(data.models||[]).map(x=>x.name).filter(Boolean);}}catch{}
   return json(res,200,{provider:engine.provider,localRuntimeAvailable:available,models,selectedModel:engine.model||(engine.provider==='openai-compatible'?process.env.VERIDEX_HOSTED_MODEL||null:process.env.VERIDEX_OLLAMA_MODEL||'qwen2.5vl:7b'),hostedEnabled:hosted});
  }
  if(req.method==='POST'&&url.pathname==='/api/analyze'){
   if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/octet-stream')return json(res,415,{error:'Content-Type must be application/octet-stream.'});
   let name=String(req.headers['x-veridex-filename']||'evidence.bin').slice(0,255);try{name=decodeURIComponent(name);}catch{return json(res,400,{error:'Invalid filename encoding.'});}
   const mime=String(req.headers['x-veridex-mime']||'').slice(0,160),declared=String(req.headers['x-veridex-modality']||''),classification=classifyMediaFile({name,type:mime});
   if(!['image','audio','video','document','3d'].includes(declared)||classification.modality!==declared)return json(res,400,{error:'File modality does not match the recognized file type.'});
   try{const bytes=await readBody(req);if(!bytes.length)return json(res,400,{error:'Empty evidence file.'});const result=await engine.analyze({name,mime,modality:declared,bytes});return json(res,200,{result});}catch(error){return json(res,error.status||400,{error:error.message||'Analysis request failed.'});}
  }
  if(req.method!=='GET')return json(res,405,{error:'Method not allowed.'});
  const file=STATIC.get(url.pathname);if(!file)return json(res,404,{error:'Not found.'});
  try{const body=await readFile(resolve(ROOT,file));res.writeHead(200,{'content-type':TYPES[extname(file)]||'application/octet-stream'});res.end(body);}catch{return json(res,500,{error:'Local Veridex assets unavailable.'});}
 });
 return Object.freeze({server,async listen(){await new Promise((ok,bad)=>{server.once('error',bad);server.listen(port,host,()=>{server.removeListener('error',bad);ok();});});return server.address();},async close(){if(server.listening)await new Promise((ok,bad)=>server.close(e=>e?bad(e):ok()));}});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const app=createVeridexLocalServer({port:Number(process.env.VERIDEX_LOCAL_PORT||4319)}),address=await app.listen();
 process.stdout.write('Veridex local-first workspace: http://127.0.0.1:'+address.port+'\n');
 process.stdout.write('Analyzer provider: '+(process.env.VERIDEX_ANALYZER_PROVIDER==='openai-compatible'&&process.env.VERIDEX_HOSTED_ENABLED==='true'?'hosted (explicitly enabled)':'local Ollama')+'\n');
 const stop=async()=>{await app.close();process.exit(0);};process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
