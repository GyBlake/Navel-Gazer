/**
 * Dependency strata and workflow prerequisite audit.
 * Context is a functional grouping; it is NOT execution order.
 * Consuming an upstream artifact is separate from producing a new revision.
 */
const compare=(a,b)=>a.localeCompare(b,'en');
export function auditDependencyOrder(index,policy){
 if(policy?.schema!=='nexus.dependency-policy.v1'||!Array.isArray(policy.strata)||!policy.strata.length)throw new TypeError('Valid dependency policy required');
 const ids=new Set();for(const s of policy.strata){if(ids.has(s.id))throw new Error('Duplicate dependency stratum: '+s.id);ids.add(s.id);}
 const code=index.nodes.filter(n=>/\.(?:mjs|cjs|js|jsx|ts|tsx)$/.test(n.path));
 const rank=new Map(),violations=(index.unresolvedModuleReferences||[]).map(r=>({kind:'unresolved-module-reference',...r}));
 for(const node of code){
  const matches=policy.strata.map((s,i)=>[s,i]).filter(([s])=>s.patterns.some(r=>new RegExp(r).test(node.path)));
  if(matches.length!==1){violations.push({kind:'stratum-coverage',path:node.path,matches:matches.map(([s])=>s.id)});continue;}
  rank.set(node.path,matches[0][1]);
 }
 const dependencies=new Map(code.map(n=>[n.path,new Set()])),dependents=new Map(code.map(n=>[n.path,new Set()]));
 const refs=index.relations.filter(e=>['literal-import','test-import'].includes(e.type)&&dependencies.has(e.from)&&dependencies.has(e.to));
 for(const e of refs){
  dependencies.get(e.from).add(e.to);dependents.get(e.to).add(e.from);
  if(!rank.has(e.from)||!rank.has(e.to))continue;
  if(rank.get(e.to)>rank.get(e.from))violations.push({kind:'dependency-inversion',consumer:e.from,requires:e.to,consumerStratum:policy.strata[rank.get(e.from)].id,requiredStratum:policy.strata[rank.get(e.to)].id});
 }
 // Deterministic Kahn ordering: an imported prerequisite appears before its consumer.
 const outstanding=new Map([...dependencies].map(([k,v])=>[k,v.size])),depth=new Map(code.map(n=>[n.path,0])),order=[];
 const sortPaths=(a,b)=>(rank.get(a)??Infinity)-(rank.get(b)??Infinity)||compare(a,b);
 const ready=[...outstanding].filter(([,n])=>n===0).map(([p])=>p).sort(sortPaths);
 while(ready.length){
  const current=ready.shift();order.push(current);
  for(const consumer of [...dependents.get(current)].sort(sortPaths)){
   depth.set(consumer,Math.max(depth.get(consumer),depth.get(current)+1));
   const remaining=outstanding.get(consumer)-1;outstanding.set(consumer,remaining);
   if(remaining===0){ready.push(consumer);ready.sort(sortPaths);}
  }
 }
 const blocked=[...outstanding].filter(([,n])=>n>0).map(([p])=>p).sort(compare);
 if(blocked.length)violations.push({kind:'circular-or-blocked-dependency',paths:blocked});
 // Required artifacts must be available before the consuming workflow stage.
 const workflows=[];
 for(const w of index.workflows){
  const positions=new Map();
  for(const s of w.stages){
   if(positions.has(s.id))violations.push({kind:'duplicate-stage',workflow:w.id,stage:s.id});
   positions.set(s.id,positions.size);
  }
  for(const [i,s] of w.stages.entries()){
   if(!Array.isArray(s.requires)||typeof s.produces!=='string'||!s.produces.trim()||i>0&&!s.requires?.length)violations.push({kind:'missing-stage-contract',workflow:w.id,stage:s.id});
   for(const required of s.requires||[]){
    if(!positions.has(required)||positions.get(required)>=i)violations.push({kind:'workflow-prerequisite-inversion',workflow:w.id,stage:s.id,requires:required});
   }
  }
  if(w.feedback&&(w.feedback.mode!=='next-revision'||!positions.has(w.feedback.from)||!positions.has(w.feedback.to)))violations.push({kind:'invalid-feedback',workflow:w.id});
  workflows.push({id:w.id,stages:w.stages.map(s=>({id:s.id,requires:s.requires||[],produces:s.produces,contexts:s.contexts})),feedback:w.feedback||null});
 }
 return {schema:'nexus.dependency-order.v1',coverage:{modules:code.length,observedModuleReferences:refs.length,ordered:order.length,strata:policy.strata.length,workflows:workflows.length},status:violations.length?'FAIL':'PASS',violations,strata:policy.strata.map(({patterns,...s})=>s),order:order.map((path,i)=>({path,position:i+1,stratum:rank.has(path)?policy.strata[rank.get(path)].id:null,depth:depth.get(path),requires:[...dependencies.get(path)].sort(compare),requiredBy:[...dependents.get(path)].sort(compare)})),workflows};
}
export function dependencyTrace(audit,target){
 const nodes=new Map(audit.order.map(n=>[n.path,n])),node=nodes.get(target);if(!node)return null;
 const collect=(direction)=>{const seen=new Set(),queue=[target];for(let i=0;i<queue.length;i++)for(const next of nodes.get(queue[i])?.[direction]||[])if(!seen.has(next)){seen.add(next);queue.push(next);}return audit.order.filter(n=>seen.has(n.path)).map(n=>({path:n.path,stratum:n.stratum,position:n.position}));};
 return {node,upstream:collect('requires'),downstream:collect('requiredBy'),note:'Literal module references only; absence of an edge does not prove runtime independence.'};
}
