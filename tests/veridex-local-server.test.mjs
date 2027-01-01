import test from 'node:test';
import assert from 'node:assert/strict';
import { request, Agent } from 'node:http';
const directStatus=(hostname,port,headers)=>new Promise((resolve,reject)=>{
 const req=request({hostname,port,path:'/',headers,agent:new Agent({keepAlive:false})},res=>{
  res.resume();res.on('end',()=>resolve(res.statusCode));
 });req.on('error',reject);req.end();
});
import { createVeridexLocalServer } from '../src/veridex-local-server.mjs';
test('local Veridex workspace serves UI and analyzer endpoint on loopback',async()=>{
 const calls=[],app=createVeridexLocalServer({port:0,analyzer:{provider:'ollama',analyze:async input=>{calls.push(input);return {schema:'veridex.analysis.v1',status:'INCONCLUSIVE',provider:'ollama',analysis:{summary:'Observed test fixture.'}};}}});
 const address=await app.listen(),base='http://127.0.0.1:'+address.port;
 try{
  const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/Media intake/i);
  const selftest=await fetch(base+'/api/veridex?selftest=1');assert.equal(selftest.status,200);assert.equal((await selftest.json()).selfTest.status,'PASS');
  const status=await fetch(base+'/api/analyzer-status');assert.equal(status.status,200);assert.equal((await status.json()).provider,'ollama');
  const receipt=await fetch(base+'/api/veridex',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'inspect-receipt',input:{schema:'veridex.receipt.v1',subject:'local receipt test',observedAt:new Date().toISOString(),status:'PASS',checks:[{id:'fingerprint',status:'PASS',detail:'Digest computed.'}]}})});
  assert.equal(receipt.status,200);assert.equal((await receipt.json()).statusMatches,true);
  const file=Buffer.from('hello local');
  const result=await fetch(base+'/api/analyze',{method:'POST',headers:{'content-type':'application/octet-stream','x-veridex-filename':'note.txt','x-veridex-mime':'text/plain','x-veridex-modality':'document'},body:file});
  assert.equal(result.status,200);assert.equal((await result.json()).result.status,'INCONCLUSIVE');assert.equal(calls.length,1);assert.equal(calls[0].bytes.toString(),'hello local');
  const blocked=await fetch(base+'/api/analyze',{method:'POST',headers:{'content-type':'application/octet-stream','x-veridex-filename':'photo.jpg','x-veridex-mime':'image/jpeg','x-veridex-modality':'document'},body:file});assert.equal(blocked.status,400);
  const cross=await fetch(base+'/',{headers:{origin:'https://attacker.example'}});assert.equal(cross.status,403);
 }finally{await app.close();}
});
test('local Veridex service refuses non-loopback binding',()=>{assert.throws(()=>createVeridexLocalServer({host:'0.0.0.0'}),/loopback/);});

test('receipt transport bounds bodies and permits only the actual same origin',async()=>{
 const app=createVeridexLocalServer({port:0,analyzer:{provider:'ollama',analyze:async()=>{throw new Error('not invoked');}}});
 const address=await app.listen(),base='http://127.0.0.1:'+address.port;
 try {
  const page=await fetch(base+'/',{headers:{origin:base}});
  assert.equal(page.status,200);
  assert.match(page.headers.get('content-security-policy'),/media-src 'self' blob:/);
  const alias=await fetch(base+'/veridex/');
  assert.equal(alias.status,200);
  assert.match(await alias.text(),/Run a live verification/);
  for(const path of ['/src/veridex.mjs','/src/evidence.mjs','/src/state.mjs']) assert.equal((await fetch(base+path)).status,200);
  const sameOrigin=await fetch(base+'/api/veridex',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({operation:'verify-evidence',input:{}})});
  assert.equal(sameOrigin.status,200);
  assert.equal((await sameOrigin.json()).check.status,'FAIL');
  const invalid=await fetch(base+'/api/veridex',{method:'POST',headers:{'content-type':'application/json'},body:'not json'});
  assert.equal(invalid.status,400);
  const oversized=await fetch(base+'/api/veridex',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'verify-evidence',input:{data:'x'.repeat(128_000)}})});
  assert.equal(oversized.status,413);
  assert.equal((await fetch(base+'/',{headers:{origin:'http://127.0.0.1:1'}})).status,403);
  assert.equal(await directStatus('127.0.0.1',address.port,{host:'untrusted.example:'+address.port}),403);
 }finally{await app.close();}
});

test('IPv6 loopback serves same-origin requests when IPv6 is available',async(t)=>{
 const app=createVeridexLocalServer({host:'::1',port:0,analyzer:{provider:'ollama',analyze:async()=>{}}});
 let address;
 try{address=await app.listen();}catch(error){if(['EADDRNOTAVAIL','EAFNOSUPPORT'].includes(error.code)){t.skip('IPv6 loopback unavailable');return;}throw error;}
 try{
  const base='http://[::1]:'+address.port;
  assert.equal(await directStatus('::1',address.port,{origin:base}),200);
 }finally{await app.close();}
});
