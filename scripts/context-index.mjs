import { execFileSync } from 'node:child_process';
import { readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { auditDependencyOrder } from '../src/dependency-order.mjs';
import { compileContextIndex,GENERATED_CONTEXT_ARTIFACTS } from '../src/context-index.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFile(resolve(root,p));
const tracked=execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
const policy=JSON.parse(await read('architecture/contexts.json'));
const index=await compileContextIndex({policy,paths:tracked,read});
const json=JSON.stringify(index)+'\n';
let markdown='# Nexus file map (generated)\n\nDo not edit this view directly. See [Context policy](contexts.json) and [Architecture](README.md).\n\n'+
 Object.entries(index.coverage).map(([k,v])=>'- **'+k+':** '+v).join('\n')+'\n';
for(const c of index.contexts){
 markdown+='\n## '+c.label+' · '+c.stage+'\n\n'+c.purpose+'\n\n| Path | Role | Surface | Source alias |\n|---|---|---|---|\n';
 for(const n of index.nodes.filter(n=>n.context===c.id))markdown+='| ['+n.path+'](../'+n.path+') | '+n.role+' | '+n.surface+' | '+(n.lineage?n.lineage.kind+' → '+n.lineage.canonical:'—')+' |\n';
}
const edgeCounts=new Map(),nodeMap=new Map(index.nodes.map(n=>[n.path,n.context]));
for(const r of index.relations){const a=nodeMap.get(r.from),b=nodeMap.get(r.to);if(a===b)continue;const key=JSON.stringify([a,b]);edgeCounts.set(key,(edgeCounts.get(key)||0)+1);}
let dot='digraph NexusContextMold {\n  graph [rankdir=LR, label="Nexus relational context mold — actual indexed references", labelloc=t, bgcolor="#111827", fontcolor="#e2e8f0"];\n  node [shape=box, style="rounded,filled", fillcolor="#164e63", fontcolor="white", fontname="Arial"];\n  edge [color="#7dd3fc", fontcolor="#e2e8f0", fontsize=10];\n  origin [label="NEXUS:0000\\nLogical source coordinate", shape=ellipse, fillcolor="#854d0e"];\n';
for(const c of index.contexts){const count=index.nodes.filter(n=>n.context===c.id).length;dot+='  '+JSON.stringify(c.id)+' [label='+JSON.stringify(c.label+'\n'+c.stage+' • '+count+' files')+'];\n';}
dot+='  origin -> "context" [style=dashed,label="navigation"];\n';
for(const [key,count] of [...edgeCounts].sort()){const [a,b]=JSON.parse(key);dot+='  '+JSON.stringify(a)+' -> '+JSON.stringify(b)+' [label="'+count+'"];\n';}dot+='}\n';
const dependencyPolicy=JSON.parse(await read('architecture/dependency-policy.json'));
const audit=auditDependencyOrder(index,dependencyPolicy);
if(audit.status!=='PASS')throw new Error('Upstream dependency audit failed: '+JSON.stringify(audit.violations,null,2));
let orderView='# Nexus dependency-first order (generated)\n\nFunctional context does not determine temporal precedence. The table lists literal module prerequisites before their consumers. Same-stratum modules are topologically ordered. Tests/build tools are downstream.\n\n';
orderView+=Object.entries(audit.coverage).map(([k,v])=>'- **'+k+':** '+v).join('\n')+'\n\n| Sequence | Stratum | Module | Direct prerequisites |\n|---:|---|---|---|\n';
for(const n of audit.order)orderView+='| '+n.position+' | '+n.stratum+' | ['+n.path+'](../'+n.path+') | '+(n.requires.join(', ')||'—')+' |\n';
for(const w of audit.workflows){orderView+='\n## '+w.id+'\n\n| Stage | Required earlier stage | Produces |\n|---|---|---|\n';for(const s of w.stages)orderView+='| '+s.id+' | '+(s.requires.join(', ')||'—')+' | '+s.produces+' |\n';orderView+='\nFeedback: '+(w.feedback?w.feedback.from+' → '+w.feedback.to+' ('+w.feedback.mode+')':'none')+'\n';}
const contents=[json,markdown,dot,JSON.stringify(audit)+'\n',orderView];
for(let i=0;i<GENERATED_CONTEXT_ARTIFACTS.length;i++){
 const f=GENERATED_CONTEXT_ARTIFACTS[i],content=contents[i];
 if(process.argv.includes('--check')){
  if(await read(f).then(x=>x.toString()).catch(()=>null)!==content)throw new Error('Context index drift: '+f+'; regenerate using npm run context:index and commit all five views');
 }else await writeFile(resolve(root,f),content);
}
console.log(JSON.stringify({context:index.coverage,dependency:audit.coverage,dependencyStatus:audit.status}));
