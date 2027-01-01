import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { compileContextIndex,queryContext,traceContext,routeContext,GENERATED_CONTEXT_ARTIFACTS } from '../src/context-index.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const load=p=>readFile(new URL('../'+p,import.meta.url));
const index=JSON.parse(await load('architecture/context-index.json'));
const policy=JSON.parse(await load('architecture/contexts.json'));

test('context index covers every tracked file exactly once with digest and workflow',()=>{
 const files=execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
 assert.deepEqual(index.nodes.map(n=>n.path).sort(),files.sort());
 const known=new Set(files);assert.equal(index.coverage.files,known.size);
 for(const n of index.nodes){
  assert.equal(n.context,policy.contexts.find(c=>c.patterns.some(r=>new RegExp(r).test(n.path))).id);
  assert.equal(traceContext(index,n.path).workflows.length>0,true,n.path);
  if(GENERATED_CONTEXT_ARTIFACTS.includes(n.path))assert.equal(n.fingerprint,null);else assert.match(n.fingerprint,/^[a-f0-9]{64}$/);
 }
 for(const edge of index.relations){assert.ok(known.has(edge.from));assert.ok(known.has(edge.to));}
});
test('deterministic compilation matches the checked-in index and does not read generated views',async()=>{
 const tracked=index.nodes.map(n=>n.path);
 const rebuilt=await compileContextIndex({policy,paths:tracked,read:async p=>{assert.ok(!GENERATED_CONTEXT_ARTIFACTS.includes(p));return load(p);}});
 assert.deepEqual(rebuilt,index);
});
test('unclassified and overlapping files fail closed',async()=>{
 const files=index.nodes.map(n=>n.path);
 await assert.rejects(compileContextIndex({policy,paths:[...files,'unplaced.txt'],read:load}),/Context coverage violation/);
 const conflicting=structuredClone(policy);conflicting.contexts[0].patterns.push('^README[.]md$');
 await assert.rejects(compileContextIndex({policy:conflicting,paths:files,read:load}),/Context coverage violation/);
});
test('source lineage retains distinct public variants and collapses exact mirrors by default',()=>{
 const m=traceContext(index,'website/world3d.mjs');assert.equal(m.node.lineage.canonical,'app/world3d.mjs');assert.equal(m.node.lineage.kind,'exact-mirror');
 assert.equal(traceContext(index,'website/world3d.html').node.lineage.kind,'surface-variant');
 const found=queryContext(index,'world3d rings',{limit:30}).results;assert.ok(found.some(r=>r.path==='app/world3d-rings.mjs'));assert.ok(!found.some(r=>r.path==='website/world3d-rings.mjs'));
 const surface=queryContext(index,'world3d rings',{surface:'public-surface',limit:30}).results;assert.ok(surface.some(r=>r.path==='website/world3d-rings.mjs'));
});
test('weighted context results expose matches and honor hard workflow, role and exclusion boundaries',()=>{
 const q=queryContext(index,'ring purchase marketplace',{workflow:'world-to-studio',role:'implementation',exclude:['delivery']});
 assert.equal(q.results[0].path,'app/world3d-rings.mjs');
 for(const r of q.results){assert.equal(r.role,'implementation');assert.notEqual(r.context,'delivery');assert.equal(r.relativeWeight,r.gravity-r.levity);assert.equal(r.matched.length+r.contextual.length+r.unmatched.length,q.terms.length);}
 assert.throws(()=>queryContext(index,'ring',{exclude:['bogus']}),/Unknown excluded context/);
});
test('exact path traces connect test, source and workflow; distinguish observed and logical routes',()=>{
 const t=traceContext(index,'src/continuous-supervisor.mjs');assert.ok(t.directTestImports.includes('tests/continuous-supervisor.test.mjs'));assert.ok(t.workflows.some(x=>x.workflow==='agent-lifecycle'));
 const observed=routeContext(index,'tests/world3d-rings.test.mjs','app/world3d-rings.mjs',{observedOnly:true});assert.equal(observed.distance,1);assert.equal(observed.steps[0].type,'test-import');
 assert.equal(routeContext(index,'src/continuous-supervisor.mjs',index.origin.id,{observedOnly:true}),null);
 const logical=routeContext(index,'src/continuous-supervisor.mjs',index.origin.id);assert.equal(logical.distance,2);assert.equal(logical.steps[1].type,'origin-membership');
});
