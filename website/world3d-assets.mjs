import {LoadingManager} from 'three';
import {inspectGlb,assertSelfContainedGltf} from '../src/world-assets/glb.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
async function sha256(buffer){const digest=await crypto.subtle.digest('SHA-256',buffer);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function mountWorldAssetManifest(target,worldId,{onReport=()=>{}}={}){
 const root=new URL('/assets/worlds/'+encodeURIComponent(worldId)+'/manifest.json',location.origin);
 const response=await fetch(root,{headers:{accept:'application/json'}});
 if(!response.ok)throw new Error('World asset manifest unavailable: HTTP '+response.status);
 const manifest=validateWorldAssetManifest(await response.json());if(manifest.worldId!==worldId)throw new Error('Wrong world asset manifest');const plan=buildWorldAssetPlan(manifest),budget=assessWorldAssetBudget(manifest);
 if(!budget.passed)throw new Error('World asset budget exceeded');
 const manager=new LoadingManager();manager.setURLModifier(uri=>{if(uri.startsWith('blob:')||uri.startsWith('data:'))return uri;throw new Error('Unverified glTF resource blocked');});const loader=new GLTFLoader(manager),mounted=[],models=[];
 for(const item of plan){
  const url=new URL(item.uri,location.origin);
  if(url.origin!==location.origin)throw new Error('Cross-origin asset URL blocked');
  const assetResponse=await fetch(url);
  if(!assetResponse.ok)throw new Error('Asset unavailable: '+item.id+' HTTP '+assetResponse.status);
  const bytes=await assetResponse.arrayBuffer();if(bytes.byteLength>64*1024*1024)throw new Error('Asset byte budget exceeded');const digest=await sha256(bytes);
  if(digest.toLowerCase()!==item.sha256.toLowerCase())throw new Error('SHA-256 provenance mismatch: '+item.id);
  if(item.format==='glb'){const inspected=inspectGlb(bytes),declared=manifest.assets.find(a=>a.id===item.id).quality.triangles;if(inspected.triangleCount>declared)throw new Error('Asset triangle count exceeds verified budget: '+item.id);}else assertSelfContainedGltf(JSON.parse(new TextDecoder().decode(bytes)));
  const gltf=await new Promise((resolve,reject)=>loader.parse(bytes,url.href.slice(0,url.href.lastIndexOf('/')+1),resolve,reject));
  const model=gltf.scene;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});model.name=item.id;model.position.set(...item.transform.position);model.rotation.set(...item.transform.rotation);model.scale.set(...item.transform.scale);models.push(model);mounted.push(item.id);
 }
 for(const model of models)target.add(model);
 const report={schema:'nexus.world-asset-qa.v1',worldId,revision:manifest.revision,manifestValid:true,assetsPlanned:plan.length,assetsMounted:mounted,budget,generatedAt:new Date().toISOString()};
 onReport(report);return report;
}
