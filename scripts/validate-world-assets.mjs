#!/usr/bin/env node
import {readFile} from 'node:fs/promises';
import {inspectGlb,assertSelfContainedGltf} from '../src/world-assets/glb.mjs';
import {createHash} from 'node:crypto';
import {resolve,dirname,join,normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const manifestPath=resolve(root,process.argv[2]||'assets/worlds/shamayim-harbor/manifest.json');
try{
 const manifest=validateWorldAssetManifest(JSON.parse(await readFile(manifestPath,'utf8')));
 const plan=buildWorldAssetPlan(manifest),results=[];
 for(const item of plan){
  const path=resolve(root,'.'+item.uri);
  if(!path.startsWith(root+ '/'))throw new Error('Asset path escapes repository: '+item.uri);
  const bytes=await readFile(path),hash=createHash('sha256').update(bytes).digest('hex');
  if(hash!==item.sha256.toLowerCase())throw new Error('SHA-256 mismatch: '+item.id);
  if(bytes.byteLength>64*1024*1024)throw new Error('Asset byte budget exceeded: '+item.id);
  if(item.format==='glb')inspectGlb(bytes);
  else assertSelfContainedGltf(JSON.parse(bytes.toString('utf8')));
  results.push({id:item.id,bytes:bytes.length,sha256:hash,format:item.format});
 }
 const qa=assessWorldAssetBudget(manifest);
 if(!qa.passed)throw new Error('World asset budget exceeded: '+JSON.stringify(qa.checks));
 process.stdout.write(JSON.stringify({schema:'nexus.world-asset-build-qa.v1',worldId:manifest.worldId,manifestValid:true,assets:results,budget:qa,passed:true},null,2)+'\n');
}catch(error){console.error('World asset validation failed:',error.message);process.exitCode=1;}
