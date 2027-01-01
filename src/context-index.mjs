/**
 * Relational Hydrodynamics: deterministic, source-oriented repository context.
 * Gravity and levity below are engineering terms, not physical quantities.
 * No embeddings, network calls, user conversation ingestion or action authority.
 */
import { createHash } from 'node:crypto';
import { posix as path } from 'node:path';

export const GENERATED_CONTEXT_ARTIFACTS=Object.freeze([
 'architecture/context-index.json','architecture/file-map.md','architecture/mold.dot','architecture/dependency-order.json','architecture/dependency-order.md'
]);
const SCHEMA='nexus.context-index.v1';
const tokenPattern=/[a-z0-9]+/g;
const stop=new Set(['the','and','for','with','from','into','this','that','src','mjs','md','json','html','css','js','test','tests']);
export function contextTokens(value){
 return [...new Set(String(value).replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(tokenPattern)?.filter(x=>x.length>1&&!stop.has(x))||[])].sort();
}
const sort=(a,b)=>a.localeCompare(b,'en');
const isSource=p=>/\.(mjs|cjs|js|jsx|ts|tsx|html|md|css)$/.test(p);
const isTest=p=>p.startsWith('tests/');
function role(p){
 if(GENERATED_CONTEXT_ARTIFACTS.includes(p))return 'generated-index';
 if(isTest(p))return 'test';
 if(p.startsWith('benchmarks/results/')||p.startsWith('verification/'))return 'historical-evidence';
 if(p.startsWith('benchmarks/'))return 'benchmark';
 if(p.startsWith('specs/')||p.startsWith('schemas/')||p.startsWith('architecture/')&&p.endsWith('.json'))return 'contract';
 if(p.endsWith('.md')&&p.startsWith('docs/'))return 'documentation';
 if(p.startsWith('assets/')||p.startsWith('worlds/')||p.startsWith('companions/'))return 'estate';
 if(p.startsWith('.github/')||p.startsWith('scripts/')||p==='package.json'||p==='package-lock.json')return 'build-control';
 if(p.endsWith('.md')||p.startsWith('.'))return 'guidance';
 return 'implementation';
}
function surface(p){
 if(p.startsWith('website/')||p.startsWith('veridex/')||['index.html','veridex.mjs','veridex.css','api/veridex.mjs'].includes(p))return 'public-surface';
 if(p.startsWith('app/')||p.startsWith('desktop/')||p.startsWith('src/')||p.startsWith('bin/'))return 'local-runtime';
 if(isTest(p)||p.startsWith('benchmarks/')||p.startsWith('verification/'))return 'verification';
 return 'repository';
}
function findRelative(from,ref,known){
 const raw=ref.split(/[?#]/)[0];if(!raw||/^(?:[a-z]+:|#|\/\/)/i.test(raw))return null;
 const root=from.startsWith('website/')?'website':from.startsWith('app/')?'app':from.startsWith('veridex/')?'veridex':'';
 let candidate=raw.startsWith('/')?path.join(root,raw.slice(1)):path.normalize(path.join(path.dirname(from),raw));
 if(from.startsWith('website/')&&!candidate.startsWith('website/')&&known.has('website/'+candidate))candidate='website/'+candidate;
 return known.has(candidate)?candidate:null;
}
function canonicalFor(p,known){
 if(p.startsWith('website/')&&!['website/index.html','website/styles.css'].includes(p)){
  const suffix=p.slice(8);
  const candidate= suffix.startsWith('src/')||suffix.startsWith('assets/')?suffix:'app/'+suffix;
  if(known.has(candidate))return candidate;
 }
 if(['veridex/veridex.css','veridex/veridex.mjs'].includes(p)&&known.has(p.split('/').at(-1)))return p.split('/').at(-1);
 return null;
}
function addPosting(map,term,id){(map[term]??=[]).push(id);}

export async function compileContextIndex({policy,paths,read}){
 if(policy?.schema!=='nexus.context-policy.v1'||!Array.isArray(policy.contexts)||!Array.isArray(policy.workflows))throw new TypeError('Valid repository context policy required');
 const ordered=[...paths].sort(sort);
 if(new Set(ordered).size!==ordered.length||ordered.some(p=>!p||p.startsWith('/')||p.split('/').includes('..')))throw new TypeError('File paths must be unique repository paths');
 const known=new Set(ordered),contexts=new Map(policy.contexts.map(c=>[c.id,c]));
 if(contexts.size!==policy.contexts.length)throw new Error('Duplicate context identifier');
 for(const c of contexts.values())for(const p of c.entrypoints)if(!known.has(p))throw new Error('Missing context entrypoint: '+p);
 for(const w of policy.workflows)for(const s of w.stages)for(const id of s.contexts)if(!contexts.has(id))throw new Error('Unknown workflow context: '+id);
 const nodes=[],nodeByPath=new Map(),edges=[],edgeKeys=new Set(),postings=Object.create(null),contextPostings=Object.create(null),external=new Set(),unresolvedModuleReferences=[];
 const relation=(from,to,type)=>{
  if(from===to||!known.has(from)||!known.has(to))return;
  const key=JSON.stringify([from,to,type]);if(!edgeKeys.has(key)){edgeKeys.add(key);edges.push({from,to,type});}
 };
 for(const c of contexts.values())for(const term of contextTokens([c.label,c.id,...c.terms].join(' ')))addPosting(contextPostings,term,c.id);
 for(const p of ordered){
  const matches=policy.contexts.filter(c=>c.patterns.some(pattern=>new RegExp(pattern).test(p)));
  if(matches.length!==1)throw new Error('Context coverage violation: '+p+' matched '+matches.map(c=>c.id).join(', '));
  const context=matches[0],generated=GENERATED_CONTEXT_ARTIFACTS.includes(p);
  const data=generated?null:Buffer.from(await read(p));
  const text=data&&isSource(p)?data.toString('utf8'):'';
  const symbols=[...new Set([...text.matchAll(/\bexport\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)].map(m=>m[1]))].sort(sort);
  const headings=p.endsWith('.md')?[...text.matchAll(/^#{1,3}\s+(.+)$/gm)].slice(0,24).map(m=>m[1].replace(/[^\p{L}\p{N}\s_-]/gu,'').trim()).filter(Boolean):[];
  const node={path:p,context:context.id,role:role(p),surface:surface(p),fingerprint:data?createHash('sha256').update(data).digest('hex'):null,bytes:data?data.length:null,symbols,headings};
  nodes.push(node);nodeByPath.set(p,node);
  for(const token of contextTokens([p,...symbols,...headings].join(' ')))addPosting(postings,token,p);
  // Literal source references, not a claim of complete dynamic/runtime reachability.
  if(/\.(mjs|cjs|js|jsx|ts|tsx)$/.test(p)){
   for(const m of text.matchAll(/\b(?:from\s+|import\s*(?:\(\s*)?|require\s*\(\s*)['"]([@A-Za-z0-9._:/-]+)['"]/g)){
    const ref=m[1],target=findRelative(p,ref,known);
    if(target)relation(p,target,isTest(p)?'test-import':'literal-import');
    else if((ref.startsWith('.')||ref.startsWith('/'))&&/\.(?:mjs|cjs|js|jsx|ts|tsx)$/.test(ref))unresolvedModuleReferences.push({from:p,reference:ref});
    else if(/^(?:node:[a-z][\w./-]*|@[\w.-]+\/[\w./-]+|[a-z][\w./-]*)$/i.test(ref))external.add(ref);
   }
  }
  if(p.endsWith('.md')){
   for(const m of text.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)){
    const target=findRelative(p,m[1],known);if(target)relation(p,target,'document-link');
   }
   for(const m of text.matchAll(/`((?:src|app|specs|tests|docs|architecture|scripts|website|bin|assets|worlds|adapters)\/[A-Za-z0-9._/-]+)`/g))if(known.has(m[1]))relation(p,m[1],'document-reference');
  }
  if(p.endsWith('.html'))for(const m of text.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)){
   const target=findRelative(p,m[1],known);if(target)relation(p,target,'page-reference');
  }
 }
 // Preserve all aliases; collapse their representation at retrieval time only.
 for(const node of nodes){
  const canonical=canonicalFor(node.path,known);if(!canonical)continue;
  node.lineage={canonical,kind:node.fingerprint===nodeByPath.get(canonical).fingerprint?'exact-mirror':'surface-variant'};
  relation(node.path,canonical,node.lineage.kind);
 }
 for(const c of contexts.values())for(const p of c.entrypoints)if(nodeByPath.get(p).context!==c.id)throw new Error('Entrypoint is assigned to the wrong context: '+p);
 const linked=new Set(policy.workflows.flatMap(w=>w.stages.flatMap(s=>s.contexts)));
 for(const id of contexts.keys())if(!linked.has(id))throw new Error('Context lacks workflow membership: '+id);
 edges.sort((a,b)=>sort(JSON.stringify(a),JSON.stringify(b)));
 const normalized=map=>Object.fromEntries(Object.keys(map).sort(sort).map(k=>[k,[...new Set(map[k])].sort(sort)]));
 return {schema:SCHEMA,origin:policy.origin,definition:'Source files are authoritative. This compiled index is navigational, not execution authority.',coverage:{files:nodes.length,contexts:contexts.size,workflows:policy.workflows.length,relations:edges.length,exactMirrors:nodes.filter(n=>n.lineage?.kind==='exact-mirror').length,surfaceVariants:nodes.filter(n=>n.lineage?.kind==='surface-variant').length},contexts:policy.contexts.map(({patterns,...c})=>c),workflows:policy.workflows,nodes,relations:edges,externalReferences:[...external].sort(sort),unresolvedModuleReferences,postings:normalized(postings),contextPostings:normalized(contextPostings)};
}
function assertIndex(index){if(index?.schema!==SCHEMA||!Array.isArray(index.nodes)||!Array.isArray(index.relations))throw new TypeError('Valid context index required');}
const viewCache=new WeakMap();
function compiledView(index){
 assertIndex(index);let cached=viewCache.get(index);if(cached)return cached;
 const byPath=new Map(index.nodes.map(n=>[n.path,n])),byContext=new Map(index.contexts.map(c=>[c.id,[]])),contexts=new Map(index.contexts.map(c=>[c.id,c]));
 const outgoing=new Map(),incoming=new Map(),tests=new Map(),workflowStages=new Map();
 const add=(map,key,value)=>{if(!map.has(key))map.set(key,[]);map.get(key).push(value);};
 for(const n of index.nodes){byContext.get(n.context).push(n.path);if(n.role==='test')add(tests,n.context,n.path);}
 for(const e of index.relations){add(outgoing,e.from,e);add(incoming,e.to,e);}
 for(const w of index.workflows)for(const s of w.stages)for(const id of s.contexts)add(workflowStages,id,{workflow:w.id,stage:s.id});
 cached={byPath,byContext,contexts,outgoing,incoming,tests,workflowStages};viewCache.set(index,cached);return cached;
}
export function traceContext(index,target){
 const view=compiledView(index),node=view.byPath.get(target);if(!node)return null;
 const incoming=view.incoming.get(target)||[];
 return {node,context:view.contexts.get(node.context),workflows:view.workflowStages.get(node.context)||[],outgoing:view.outgoing.get(target)||[],incoming,directTestImports:incoming.filter(e=>e.type==='test-import').map(e=>e.from),contextTests:view.tests.get(node.context)||[]};
}
/**
 * Relative-tendency retrieval. G = matched fraction (direct + weaker contextual
 * support), L = unmatched fraction. Exact mirrors collapse to a source alias
 * unless the user explicitly asks for a surface. No source content is read.
 */
export function queryContext(index,query,{workflow=null,surface=null,role=null,exclude=[],limit=12,includeMirrors=false,explain=false}={}){
 assertIndex(index);if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw new RangeError('Limit must be 1–100');
 const terms=contextTokens(query);if(!terms.length)throw new TypeError('Query must contain meaningful terms');
 const w=workflow?index.workflows.find(w=>w.id===workflow):null;if(workflow&&!w)throw new TypeError('Unknown workflow: '+workflow);
 const eligible=w?new Set(w.stages.flatMap(s=>s.contexts)):null,excluded=new Set(exclude);
 if(exclude.some(id=>!index.contexts.some(c=>c.id===id)))throw new TypeError('Unknown excluded context');
 if(surface&&!index.nodes.some(n=>n.surface===surface))throw new TypeError('Unknown surface');
 if(role&&!index.nodes.some(n=>n.role===role))throw new TypeError('Unknown role');
 const contextMatches=new Map(),directMatches=new Map(),{byPath,byContext}=compiledView(index);
 for(const term of terms){
  for(const id of index.contextPostings[term]||[]){if(!contextMatches.has(id))contextMatches.set(id,new Set());contextMatches.get(id).add(term);}
  for(const p of index.postings[term]||[]){if(!directMatches.has(p))directMatches.set(p,new Set());directMatches.get(p).add(term);}
 }
 const candidates=new Set(directMatches.keys());for(const id of contextMatches.keys())for(const p of byContext.get(id)||[])candidates.add(p);
 const ranked=[];
 for(const p of candidates){
  const n=byPath.get(p);if(eligible&&!eligible.has(n.context)||excluded.has(n.context)||surface&&n.surface!==surface||role&&n.role!==role)continue;
  if(!includeMirrors&&!surface&&n.lineage?.kind==='exact-mirror')continue;
  const direct=directMatches.get(p)||new Set(),contextual=contextMatches.get(n.context)||new Set();
  const relative=[...contextual].filter(t=>!direct.has(t)),missing=terms.filter(t=>!direct.has(t)&&!contextual.has(t));
  const gravity=(direct.size+relative.length*.35)/terms.length,levity=missing.length/terms.length;
  ranked.push({path:p,context:n.context,role:n.role,surface:n.surface,gravity,levity,relativeWeight:gravity-levity,matched:[...direct].sort(sort),contextual:relative.sort(sort),unmatched:missing,canonical:n.lineage?.canonical||p});
 }
 ranked.sort((a,b)=>b.relativeWeight-a.relativeWeight||b.gravity-a.gravity||sort(a.path,b.path));
 return {query,terms,workflow,surface,role,candidates:candidates.size,results:ranked.slice(0,limit).map(x=>{const trace=traceContext(index,x.path);return {...x,workflows:trace.workflows,directTestImports:trace.directTestImports,...(explain?{trace}:{})};})};
}


/** Shortest relation path. Observed source edges take precedence over logical membership.
 * Membership routes are explicitly labelled and cannot be mistaken for imports.
 */
export function routeContext(index,from,to,{observedOnly=false}={}){
 const view=compiledView(index),origin=index.origin.id;
 const contextId=id=>'context:'+id;
 const valid=id=>id===origin||view.byPath.has(id)||id.startsWith('context:')&&view.contexts.has(id.slice(8));
 if(!valid(from)||!valid(to))throw new TypeError('Unknown source, target or context');
 const find=logical=>{
  const queue=[from],seen=new Set([from]),previous=new Map();
  for(let at=0;at<queue.length;at++){
   const current=queue[at];if(current===to){const steps=[];let p=to;while(p!==from){const e=previous.get(p);steps.unshift(e);p=e.from;}return {from,to,steps,distance:steps.length,mode:logical?'logical-membership-allowed':'observed-references'};}
   const neighbors=[];
   for(const e of view.outgoing.get(current)||[])neighbors.push({from:current,to:e.to,type:e.type,direction:'forward'});
   for(const e of view.incoming.get(current)||[])neighbors.push({from:current,to:e.from,type:e.type,direction:'reverse'});
   if(logical){
    const node=view.byPath.get(current);
    if(node)neighbors.push({from:current,to:contextId(node.context),type:'context-membership',direction:'up'});
    else if(current===origin){for(const id of view.contexts.keys())neighbors.push({from:current,to:contextId(id),type:'origin-membership',direction:'down'});}
    else if(current.startsWith('context:')){neighbors.push({from:current,to:origin,type:'origin-membership',direction:'up'});for(const p of view.byContext.get(current.slice(8))||[])neighbors.push({from:current,to:p,type:'context-membership',direction:'down'});}
   }
   neighbors.sort((a,b)=>sort(a.to,b.to)||sort(a.type,b.type));
   for(const e of neighbors)if(!seen.has(e.to)){seen.add(e.to);previous.set(e.to,e);queue.push(e.to);}
  }
  return null;
 };
 return find(false)||(observedOnly?null:find(true));
}
