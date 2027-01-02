#!/usr/bin/env node
import {readFile,readdir} from 'node:fs/promises';
import {inspectGlb,assertSelfContainedGltf} from '../src/world-assets/glb.mjs';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
try{
 const paths=process.argv[2]?[resolve(root,process.argv[2])]:await Promise.all((await readdir(resolve(root,'assets/worlds'),{withFileTypes:true})).filter(d=>d.isDirectory()).map(d=>resolve(root,'assets/worlds',d.name,'manifest.json')));
 const worlds=[];
 for(const path of paths.sort()){
 const manifest=validateWorldAssetManifest(JSON.parse(await readFile(path,'utf8'))),plan=buildWorldAssetPlan(manifest),assets=[];
 for(const item of plan){
  const assetPath=resolve(root,'.'+item.uri);
  if(!assetPath.startsWith(root+'/'))throw new Error('Asset path escapes repository: '+item.uri);
  const bytes=await readFile(assetPath),hash=createHash('sha256').update(bytes).digest('hex');
  if(hash!==item.sha256.toLowerCase())throw new Error('SHA-256 mismatch: '+item.id);
  if(bytes.byteLength>64*1024*1024)throw new Error('Asset byte budget exceeded: '+item.id);
  let triangles=null;
  if(item.format==='glb'){const inspection=inspectGlb(bytes);triangles=inspection.triangleCount;if(triangles>manifest.assets.find(a=>a.id===item.id).quality.triangles)throw Error('Actual geometry exceeds declared budget: '+item.id);}
  else assertSelfContainedGltf(JSON.parse(bytes.toString('utf8')));
  assets.push({id:item.id,bytes:bytes.length,sha256:hash,format:item.format,triangles});
 }
 const budget=assessWorldAssetBudget(manifest);if(!budget.passed)throw Error('World asset budget exceeded: '+manifest.worldId);
 worlds.push({worldId:manifest.worldId,manifestValid:true,assets,budget,passed:true});
 }
 process.stdout.write(JSON.stringify({schema:'nexus.world-asset-build-qa.v2',worlds,passed:worlds.every(w=>w.passed)},null,2)+'\n');
}catch(error){console.error('World asset validation failed:',error.message);process.exitCode=1;}
