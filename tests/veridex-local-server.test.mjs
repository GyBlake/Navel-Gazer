import test from 'node:test';
import assert from 'node:assert/strict';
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
