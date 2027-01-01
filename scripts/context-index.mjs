import { execFileSync } from 'node:child_process';
import { readFile,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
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
const contents=[json,markdown,dot];
for(let i=0;i<GENERATED_CONTEXT_ARTIFACTS.length;i++){
 const f=GENERATED_CONTEXT_ARTIFACTS[i],content=contents[i];
 if(process.argv.includes('--check')){
  if(await read(f).then(x=>x.toString()).catch(()=>null)!==content)throw new Error('Context index drift: '+f+'; regenerate using npm run context:index and commit all three views');
 }else await writeFile(resolve(root,f),content);
}
console.log(JSON.stringify(index.coverage));
