import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {auditDependencyOrder,dependencyTrace} from '../src/dependency-order.mjs';
import hosted from '../api/veridex.mjs';
import shared from '../src/veridex-receipt-handler.mjs';
const read=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const index=await read('architecture/context-index.json'),policy=await read('architecture/dependency-policy.json'),generated=await read('architecture/dependency-order.json');

test('every tracked code module is ordered, no inversions, all dependencies precede consumers',()=>{
 const result=auditDependencyOrder(index,policy);assert.deepEqual(result,generated);assert.equal(result.status,'PASS');assert.equal(result.coverage.ordered,result.coverage.modules);
 const pos=new Map(result.order.map(n=>[n.path,n.position]));
 for(const n of result.order)for(const dep of n.requires)assert.ok(pos.get(dep)<n.position,n.path+' -> '+dep);
 assert.ok(pos.get('src/evidence.mjs')<pos.get('src/event.mjs'));
 assert.ok(pos.get('src/event.mjs')<pos.get('src/runtime.mjs'));
 assert.ok(pos.get('src/runtime.mjs')<pos.get('src/filesystem.mjs'));
 assert.ok(pos.get('src/local-app-server.mjs')<pos.get('src/index.mjs'));
});
test('local and hosted receipt transports consume the same upstream handler, never each other',()=>{
 assert.equal(hosted,shared);
 for(const p of ['api/veridex.mjs','src/veridex-local-server.mjs']){
  const trace=dependencyTrace(generated,p);assert.ok(trace.node.requires.includes('src/veridex-receipt-handler.mjs'));
  assert.ok(!trace.node.requires.includes('api/veridex.mjs'));
 }
});
test('a higher-level import added to a foundation module fails the declared strata gate',()=>{
 const bad=structuredClone(index);bad.relations.push({from:'src/evidence.mjs',to:'api/veridex.mjs',type:'literal-import'});
 const result=auditDependencyOrder(bad,policy);assert.equal(result.status,'FAIL');assert.ok(result.violations.some(v=>v.kind==='dependency-inversion'&&v.consumer==='src/evidence.mjs'));
});
test('even same-layer circular dependencies fail topological ordering',()=>{
 const bad=structuredClone(index);bad.relations.push({from:'src/entity.mjs',to:'src/resource.mjs',type:'literal-import'});
 const result=auditDependencyOrder(bad,policy);assert.ok(result.violations.some(v=>v.kind==='circular-or-blocked-dependency'&&v.paths.includes('src/entity.mjs')));
});
test('workflow cannot consume an artifact produced by a later stage; feedback requires a new revision',()=>{
 const bad=structuredClone(index),w=bad.workflows.find(w=>w.id==='world-to-studio');
 w.stages[0].requires=[w.stages.at(-1).id];w.feedback.mode='same-revision';
 const result=auditDependencyOrder(bad,policy);assert.ok(result.violations.some(v=>v.kind==='workflow-prerequisite-inversion'));assert.ok(result.violations.some(v=>v.kind==='invalid-feedback'));
});

test('missing literal local module references fail the upstream gate',()=>{
 const bad=structuredClone(index);bad.unresolvedModuleReferences=[{from:'src/runtime.mjs',reference:'./missing.mjs'}];
 const result=auditDependencyOrder(bad,policy);assert.equal(result.status,'FAIL');assert.ok(result.violations.some(v=>v.kind==='unresolved-module-reference'));
});
