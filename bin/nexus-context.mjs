#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { dependencyTrace } from '../src/dependency-order.mjs';
import { queryContext,traceContext,routeContext } from '../src/context-index.mjs';
const index=JSON.parse(await readFile(new URL('../architecture/context-index.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
if(args[0]==='--dependencies'){
 const audit=JSON.parse(await readFile(new URL('../architecture/dependency-order.json',import.meta.url),'utf8'));
 const result=args[1]?dependencyTrace(audit,args[1]):audit;
 if(!result){console.error('Unknown indexed module');process.exitCode=1;}else console.log(JSON.stringify(result,null,2));
}else if(!args.length||args.includes('--help')){
 console.log('nexus-context <query> [--workflow ID] [--surface ID] [--role ID] [--exclude CONTEXT] [--limit N]\nnexus-context --path FILE\nnexus-context --workflows\nnexus-context --dependencies [FILE]\nnexus-context --route FROM TO [--observed-only]');
}else if(args[0]==='--path'){
 const result=traceContext(index,args[1]);if(!result){console.error('Unknown tracked file');process.exitCode=1;}else console.log(JSON.stringify(result,null,2));
}else if(args[0]==='--route'){
 const result=routeContext(index,args[1],args[2],{observedOnly:args.includes('--observed-only')});console.log(JSON.stringify(result,null,2));
}else if(args[0]==='--workflows'){
 console.log(JSON.stringify(index.workflows,null,2));
}else{
 const options={exclude:[]},words=[];
 for(let i=0;i<args.length;i++){
  const a=args[i];if(a==='--workflow'||a==='--surface'||a==='--role'||a==='--exclude'||a==='--limit'){
   const value=args[++i];if(!value)throw new TypeError('Missing value for '+a);
   if(a==='--exclude')options.exclude.push(value);
   else options[a.slice(2)]=a==='--limit'?Number(value):value;
  }else if(a==='--explain')options.explain=true;
  else if(a==='--include-mirrors')options.includeMirrors=true;
  else if(a.startsWith('--'))throw new Error('Unknown option: '+a);
  else words.push(a);
 }
 console.log(JSON.stringify(queryContext(index,words.join(' '),options),null,2));
}
