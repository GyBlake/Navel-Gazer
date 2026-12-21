import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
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
  const gltf=await new Promise((resolve,reject)=>loader.load(url.href,resolve,undefined,reject));
  const model=gltf.scene;model.name=item.id;model.position.set(...item.transform.position);model.rotation.set(...item.transform.rotation);model.scale.set(...item.transform.scale);target.add(model);mounted.push(item.id);
 }
 const report={schema:'nexus.world-asset-qa.v1',worldId,revision:manifest.revision,manifestValid:true,assetsPlanned:plan.length,assetsMounted:mounted,budget,generatedAt:new Date().toISOString()};
 onReport(report);return report;
}
