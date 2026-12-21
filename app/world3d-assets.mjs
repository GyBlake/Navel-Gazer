import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
async function sha256(buffer){const digest=await crypto.subtle.digest('SHA-256',buffer);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function mountWorldAssetManifest(target,worldId,{onReport=()=>{}}={}){
 const root=new URL('/assets/worlds/'+encodeURIComponent(worldId)+'/manifest.json',location.origin);
 const response=await fetch(root,{headers:{accept:'application/json'}});
 if(!response.ok)throw new Error('World asset manifest unavailable: HTTP '+response.status);
 const manifest=validateWorldAssetManifest(await response.json()),plan=buildWorldAssetPlan(manifest),budget=assessWorldAssetBudget(manifest);
 if(!budget.passed)throw new Error('World asset budget exceeded');
 const loader=new GLTFLoader(),mounted=[];
 for(const item of plan){
  const url=new URL(item.uri,location.origin);
  if(url.origin!==location.origin)throw new Error('Cross-origin asset URL blocked');
  const assetResponse=await fetch(url);
  if(!assetResponse.ok)throw new Error('Asset unavailable: '+item.id+' HTTP '+assetResponse.status);
  const bytes=await assetResponse.arrayBuffer(),digest=await sha256(bytes);
  if(digest.toLowerCase()!==item.sha256.toLowerCase())throw new Error('SHA-256 provenance mismatch: '+item.id);
  const gltf=await new Promise((resolve,reject)=>loader.parse(bytes,url.href.slice(0,url.href.lastIndexOf('/')+1),resolve,reject));
  const model=gltf.scene;model.name=item.id;model.position.set(...item.transform.position);model.rotation.set(...item.transform.rotation);model.scale.set(...item.transform.scale);target.add(model);mounted.push(item.id);
 }
 const report={schema:'nexus.world-asset-qa.v1',worldId,revision:manifest.revision,manifestValid:true,assetsPlanned:plan.length,assetsMounted:mounted,budget,generatedAt:new Date().toISOString()};
 onReport(report);return report;
}
