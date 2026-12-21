#!/usr/bin/env node
import {readFile,stat} from 'node:fs/promises';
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
  if(item.format==='glb'){
   if(bytes.length<20||bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw new Error('Invalid GLB 2.0 header/length: '+item.id);
  }else{
   const gltf=JSON.parse(bytes.toString('utf8'));
   for(const ref of [...(gltf.buffers||[]),...(gltf.images||[])])if(ref.uri&&!ref.uri.startsWith('data:')){
    if(ref.uri.includes('..')||ref.uri.startsWith('/')||/^[a-z]+:/i.test(ref.uri))throw new Error('Unsafe external glTF dependency: '+item.id+' -> '+ref.uri);
    const dep=resolve(dirname(path),normalize(ref.uri));if(!dep.startsWith(dirname(path)+'/'))throw new Error('glTF dependency escapes asset folder: '+ref.uri);await stat(dep);
   }
  }
  results.push({id:item.id,bytes:bytes.length,sha256:hash,format:item.format});
 }
 const qa=assessWorldAssetBudget(manifest);
 if(!qa.passed)throw new Error('World asset budget exceeded: '+JSON.stringify(qa.checks));
 process.stdout.write(JSON.stringify({schema:'nexus.world-asset-build-qa.v1',worldId:manifest.worldId,manifestValid:true,assets:results,budget:qa,passed:true},null,2)+'\n');
}catch(error){console.error('World asset validation failed:',error.message);process.exitCode=1;}
