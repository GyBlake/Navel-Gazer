import {assertWorldManifest} from './manifest.mjs';
const applyTransform=(node,transform)=>{for(const key of ['position','rotation','scale']){const target=node[key],value=transform[key];if(target?.set)target.set(value.x,value.y,value.z);else if(target)Object.assign(target,value);else node[key]={...value};}};
export async function assembleWorldScene(manifest,{scene,loadAsset,createProcedural,verifyAsset}={}) {
 assertWorldManifest(manifest);
 if(!scene||typeof scene.add!=='function')throw new TypeError('scene must expose add(node)');
 if(typeof loadAsset!=='function'||typeof createProcedural!=='function')throw new TypeError('loadAsset and createProcedural adapters are required');
 const assets=new Map(manifest.assets.map(asset=>[asset.id,asset])),assembled=[],diagnostics=[],verified=new Set();
 if(assets.size&&typeof verifyAsset!=='function')throw new TypeError('verifyAsset(asset) is required when the manifest contains authored assets');
 for(const placement of manifest.placements){let node,source;
  if(placement.assetId){const asset=assets.get(placement.assetId);try{if(!verified.has(asset.id)){const receipt=await verifyAsset(asset);if(receipt?.valid!==true)throw new Error('Asset integrity verifier did not return valid:true');verified.add(asset.id);}node=await loadAsset(asset);source=asset.format;}catch(error){if(!placement.proceduralFallback)throw new Error('Asset load failed for '+placement.id+': '+error.message);node=await createProcedural(placement.proceduralFallback.factory,placement.proceduralFallback.parameters);source='procedural-fallback';diagnostics.push({code:'ASSET_LOAD_FALLBACK',placementId:placement.id,message:error.message});}}
  else{node=await createProcedural(placement.procedural.factory,placement.procedural.parameters);source='procedural';}
  if(!node||typeof node!=='object')throw new TypeError('Scene factory returned no node for '+placement.id);
  node.name=placement.id;applyTransform(node,placement.transform);scene.add(node);assembled.push({placementId:placement.id,node,source});
 }
 return Object.freeze({worldId:manifest.world.id,revision:manifest.world.revision,assembled:Object.freeze(assembled),diagnostics:Object.freeze(diagnostics)});
}
export function evaluateWorldPerformance(metrics,budgets) {
 const fields=[['drawCalls','maxDrawCalls'],['triangles','maxTriangles'],['textureBytes','maxTextureBytes'],['frameTimeMs','maxFrameTimeMs']];
 const checks=fields.map(([metric,budget])=>{const value=metrics?.[metric],limit=budgets?.[budget],valid=Number.isFinite(value)&&value>=0&&Number.isFinite(limit)&&limit>0;return Object.freeze({metric,value,limit,status:!valid?'UNMEASURED':value<=limit?'PASS':'FAIL'});});
 return Object.freeze({status:checks.every(c=>c.status==='PASS')?'PASS':checks.some(c=>c.status==='FAIL')?'FAIL':'UNMEASURED',checks:Object.freeze(checks)});
}
