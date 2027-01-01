import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { queryContext,contextTokens } from '../src/context-index.mjs';
const start=performance.now(),bytes=await readFile(new URL('../architecture/context-index.json',import.meta.url)),index=JSON.parse(bytes);
const loadMs=performance.now()-start;
const tasks=[
 ['continuous supervisor checkpoint','src/continuous-supervisor.mjs'],
 ['SHA256 GLB asset integrity','src/world-assets/glb.mjs'],
 ['ring purchase marketplace','app/world3d-rings.mjs'],
 ['cinema swarm world seed','adapters/cinema-swarm/world-seed.mjs'],
 ['governed tool execution broker','src/mcp-execution-broker.mjs'],
 ['veridex multimodal analyzer','src/veridex-analyzers.mjs'],
 ['weighted graph shortest path','src/structure/weighted-graph.mjs'],
 ['context index source route','src/context-index.mjs']
];
const baseline=query=>{const terms=contextTokens(query);return index.nodes.map(n=>({path:n.path,score:contextTokens(n.path).filter(x=>terms.includes(x)).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.path.localeCompare(b.path)).slice(0,5).map(x=>x.path);};
const contextual=q=>queryContext(index,q,{role:'implementation',limit:5}).results.map(x=>x.path);
const cases=tasks.map(([query,target])=>({query,target,indexHit:contextual(query).includes(target),pathnameHit:baseline(query).includes(target)}));
const sample=fn=>{const times=[];for(let i=0;i<40;i++)for(const [q] of tasks){const start=performance.now();fn(q);times.push(performance.now()-start);}times.sort((a,b)=>a-b);return {medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)]};};
console.log(JSON.stringify({schema:'nexus.context-benchmark.v1',indexBytes:bytes.length,indexLoadMs:loadMs,files:index.coverage.files,cases,indexHitAt5:cases.filter(c=>c.indexHit).length,pathnameHitAt5:cases.filter(c=>c.pathnameHit).length,contextQuery:sample(contextual),pathnameScan:sample(baseline),limitations:'Eight hand-authored repository routes, warmed in-process queries, lexical baseline only; not a scientific corpus or an inference-latency claim.'},null,2));
