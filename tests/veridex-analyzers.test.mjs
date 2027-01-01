import test from 'node:test';
import assert from 'node:assert/strict';
import { createVeridexAnalyzer, createOllamaAnalyzer, createOpenAICompatibleAnalyzer, VERIDEX_ANALYZER_SCHEMA } from '../src/veridex-analyzers.mjs';
import { prepareLocalMedia } from '../src/veridex-preprocessors.mjs';
const valid={summary:'A test image.',observations:['One visible object.'],limitations:['Low resolution.'],confidence:0.7};
const response=content=>({ok:true,status:200,json:async()=>({message:{content:JSON.stringify(content)}})});
test('Ollama adapter sends image evidence to local vision endpoint',async()=>{let request;const a=createOllamaAnalyzer({fetchImpl:async(url,o)=>{request={url,body:JSON.parse(o.body)};return response(valid);}});const r=await a.analyzePrepared({text:'Inspect image.',images:['YWJj']});assert.equal(r.schema,VERIDEX_ANALYZER_SCHEMA);assert.equal(request.url,'http://127.0.0.1:11434/api/chat');assert.deepEqual(request.body.messages[1].images,['YWJj']);});
test('hosted adapter requires credentials and hosted opt-in',async()=>{assert.throws(()=>createOpenAICompatibleAnalyzer({model:'test',apiKey:''}),/API key/);const a=createVeridexAnalyzer({provider:'openai-compatible',hostedEnabled:false});const r=await a.analyze({name:'x.txt',modality:'document',bytes:Buffer.from('text')});assert.equal(r.status,'UNMEASURED');assert.equal(r.provider,'none');assert.match(r.reason,/disabled/);});
test('local analyzer fails closed when Ollama is unavailable',async()=>{const a=createVeridexAnalyzer({localOptions:{fetchImpl:async()=>{throw Object.assign(new Error('offline'),{code:'ECONNREFUSED'});}}});const r=await a.analyze({name:'note.txt',modality:'document',bytes:Buffer.from('hello')});assert.equal(r.status,'UNMEASURED');assert.equal(r.errorCode,'ANALYZER_UNAVAILABLE');});
test('model observations never become PASS',async()=>{const a=createVeridexAnalyzer({localOptions:{fetchImpl:async()=>response(valid)}});const r=await a.analyze({name:'note.txt',modality:'document',bytes:Buffer.from('hello')});assert.equal(r.status,'INCONCLUSIVE');assert.equal(r.analysis.summary,valid.summary);});
test('malformed model output remains unmeasured',async()=>{const a=createVeridexAnalyzer({localOptions:{fetchImpl:async()=>({ok:true,json:async()=>({message:{content:'not-json'}})})}});const r=await a.analyze({name:'note.txt',modality:'document',bytes:Buffer.from('hello')});assert.equal(r.status,'UNMEASURED');assert.equal(r.errorCode,'ANALYZER_INVALID_OUTPUT');});
test('local preprocessor extracts text and basic 3D structure only',async()=>{const text=await prepareLocalMedia({name:'brief.md',modality:'document',bytes:Buffer.from('# Evidence')});assert.equal(text.supported,true);assert.match(text.text,/Evidence/);const obj=await prepareLocalMedia({name:'mesh.obj',modality:'3d',bytes:Buffer.from('v 0 0 0\nv 1 0 0\nf 1 2 3\n')});assert.equal(obj.supported,true);assert.match(obj.text,/"vertices":2/);const unknown=await prepareLocalMedia({name:'asset.fbx',modality:'3d',bytes:Buffer.from('FBX')});assert.equal(unknown.supported,false);});

test('hosted analyzer preserves detected image MIME and rejects unknown bytes before transfer',async()=>{
 let calls=0,input;
 const a=createOpenAICompatibleAnalyzer({model:'fixture',apiKey:'fixture-secret',fetchImpl:async(url,options)=>{
  calls++;input=JSON.parse(options.body);
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(valid)}}]})};
 }});
 const image=Buffer.from([137,80,78,71,13,10,26,10,0]).toString('base64');
 await a.analyzePrepared({images:[image]});
 assert.match(input.messages[1].content[1].image_url.url,/^data:image\/png;base64,/);
 await assert.rejects(a.analyzePrepared({images:[Buffer.from('unknown').toString('base64')]}),/format could not be identified/);
 assert.equal(calls,1);
});

test('Ollama abort timeout remains explicitly UNMEASURED',async()=>{
 const a=createVeridexAnalyzer({localOptions:{fetchImpl:async()=>{throw new DOMException('timed out','TimeoutError');}}});
 const r=await a.analyze({name:'x.txt',modality:'document',bytes:Buffer.from('evidence')});
 assert.equal(r.status,'UNMEASURED');assert.equal(r.errorCode,'ANALYZER_TIMEOUT');
});
