import {LoadingManager} from 'three';
import {inspectGlb,assertSelfContainedGltf} from '../src/world-assets/glb.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {validateWorldAssetManifest,buildWorldAssetPlan,assessWorldAssetBudget} from '../src/world-assets.mjs';
async function sha256(buffer){const digest=await crypto.subtle.digest('SHA-256',buffer);return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');}
// A bounded, content-addressed cache keeps validated source bytes, not scene
// objects or private companion files. Each mount rechecks the digest.
export function createVerifiedAssetByteCache({maxBytes=8*1024*1024,maxEntries=16}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<1||!Number.isSafeInteger(maxEntries)||maxEntries<1)throw new TypeError('Invalid asset cache budget');
 const entries=new Map();let bytes=0;
 return {get(key){const value=entries.get(key);if(!value)return null;entries.delete(key);entries.set(key,value);return value.slice(0);},
  set(key,value){if(!(value instanceof ArrayBuffer)||value.byteLength>maxBytes||!value.byteLength)return false;
   if(entries.has(key)){bytes-=entries.get(key).byteLength;entries.delete(key);}const copy=value.slice(0);entries.set(key,copy);bytes+=copy.byteLength;
   while(bytes>maxBytes||entries.size>maxEntries){const first=entries.keys().next().value;bytes-=entries.get(first).byteLength;entries.delete(first);}return true;},
  snapshot:()=>({bytes,entries:entries.size,maxBytes,maxEntries})};
}
const byteCache=createVerifiedAssetByteCache();
function disposeModels(models){const geometries=new Set(),materials=new Set(),textures=new Set();for(const model of models)model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}
export async function mountWorldAssetManifest(target,worldId,{onReport=()=>{},signal,cache=byteCache}={}){
 signal?.throwIfAborted();
 const root=new URL('/assets/worlds/'+encodeURIComponent(worldId)+'/manifest.json',location.origin);
 const response=await fetch(root,{headers:{accept:'application/json'},signal});
 if(!response.ok)throw new Error('World asset manifest unavailable: HTTP '+response.status);
 const manifest=validateWorldAssetManifest(await response.json());if(manifest.worldId!==worldId)throw new Error('Wrong world asset manifest');const plan=buildWorldAssetPlan(manifest),budget=assessWorldAssetBudget(manifest);
 if(!budget.passed)throw new Error('World asset budget exceeded');
 const manager=new LoadingManager();manager.setURLModifier(uri=>{if(uri.startsWith('blob:')||uri.startsWith('data:'))return uri;throw new Error('Unverified glTF resource blocked');});const loader=new GLTFLoader(manager),mounted=[],models=[],verifiedAssets=[];let networkBytes=0;
 try{for(const item of plan){
  signal?.throwIfAborted();
  const url=new URL(item.uri,location.origin);
  if(url.origin!==location.origin)throw new Error('Cross-origin asset URL blocked');
  const cacheKey=url.href+'#'+item.sha256.toLowerCase();let bytes=cache.get(cacheKey),source=bytes?'verified-cache':'network';
  if(!bytes){const assetResponse=await fetch(url,{signal});if(!assetResponse.ok)throw new Error('Asset unavailable: '+item.id+' HTTP '+assetResponse.status);bytes=await assetResponse.arrayBuffer();networkBytes+=bytes.byteLength;}
  signal?.throwIfAborted();if(bytes.byteLength>64*1024*1024)throw new Error('Asset byte budget exceeded');const digest=await sha256(bytes);
  if(digest.toLowerCase()!==item.sha256.toLowerCase())throw new Error('SHA-256 provenance mismatch: '+item.id);
  if(item.format==='glb'){const inspected=inspectGlb(bytes),declared=manifest.assets.find(a=>a.id===item.id).quality.triangles;if(inspected.triangleCount>declared)throw new Error('Asset triangle count exceeds verified budget: '+item.id);}else assertSelfContainedGltf(JSON.parse(new TextDecoder().decode(bytes)));
  const gltf=await new Promise((resolve,reject)=>loader.parse(bytes,url.href.slice(0,url.href.lastIndexOf('/')+1),resolve,reject));
  const model=gltf.scene;models.push(model);signal?.throwIfAborted();if(source==='network')cache.set(cacheKey,bytes);model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});model.name=item.id;model.position.set(...item.transform.position);model.rotation.set(...item.transform.rotation);model.scale.set(...item.transform.scale);mounted.push(item.id);verifiedAssets.push({id:item.id,sha256:digest,bytes:bytes.byteLength,source});
 }
 signal?.throwIfAborted();
 }catch(error){disposeModels(models);throw error;}
 for(const model of models)target.add(model);
 const report={schema:'nexus.world-asset-qa.v1',worldId,revision:manifest.revision,manifestValid:true,assetsPlanned:plan.length,assetsMounted:mounted,verifiedAssets,totalVerifiedBytes:verifiedAssets.reduce((sum,item)=>sum+item.bytes,0),networkBytes,cache:cache.snapshot(),budget,generatedAt:new Date().toISOString()};
 onReport(report);return report;
}
