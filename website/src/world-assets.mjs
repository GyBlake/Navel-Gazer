const ID=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SHA=/^[a-f0-9]{64}$/i;
const fail=(message)=>{throw new TypeError(message);};
const finite3=(v,label)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)||fail(label+" must be three finite numbers");
export function validateWorldAssetManifest(m){
 if(!m||typeof m!=="object"||Array.isArray(m))fail("manifest must be an object");
 if(m.schema!=="nexus.world-assets.v1")fail("unsupported asset manifest schema");
 if(typeof m.worldId!=="string"||!ID.test(m.worldId))fail("worldId is invalid");
 if(!Number.isSafeInteger(m.revision)||m.revision<1)fail("revision must be a positive integer");
 if(m.units!=="meters"||m.coordinateSystem!=="right-handed-y-up")fail("unsupported world units or coordinate system");
 if(!Array.isArray(m.assets))fail("assets must be an array");
 const ids=new Set();
 for(const [i,a] of m.assets.entries()){
  const p="assets["+i+"]";
  if(!a||typeof a!=="object")fail(p+" must be an object");
  if(typeof a.id!=="string"||!ID.test(a.id)||ids.has(a.id))fail(p+".id is invalid or duplicated");
  ids.add(a.id);
  if(!["character","creature","environment","prop","vegetation","vehicle","effect"].includes(a.kind))fail(p+".kind is unsupported");
  if(!["glb","gltf"].includes(a.format))fail(p+".format must be glb or gltf");
  if(typeof a.uri!=="string"||!a.uri.startsWith("/assets/worlds/"+m.worldId+"/")||a.uri.includes("..")||!/^\/assets\/worlds\/[A-Za-z0-9_-]+\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:glb|gltf)$/i.test(a.uri))fail(p+".uri must be a local path inside this world's asset estate");
  if(!a.uri.toLowerCase().endsWith(a.format==="glb"?".glb":".gltf"))fail(p+".uri extension does not match format");
  if(!a.license||typeof a.license!=="object"||!["Apache-2.0","CC0-1.0","CC-BY-4.0","CC-BY-SA-4.0","LicenseRef-Proprietary","LicenseRef-User-Provided"].includes(a.license.spdx))fail(p+".license.spdx must be an approved explicit license identifier");
  for(const k of ["source","author","attribution"])if(typeof a.license[k]!=="string"||!a.license[k].trim())fail(p+".license."+k+" is required");
  if(!a.provenance||typeof a.provenance!=="object"||typeof a.provenance.origin!=="string"||!a.provenance.origin.trim()||typeof a.provenance.createdAt!=="string"||!Number.isFinite(Date.parse(a.provenance.createdAt))||!SHA.test(a.provenance.sha256||""))fail(p+".provenance requires origin, ISO date and SHA-256");
  if(!a.transform||typeof a.transform!=="object")fail(p+".transform is required");
  finite3(a.transform.position,p+".transform.position");finite3(a.transform.rotation,p+".transform.rotation");finite3(a.transform.scale,p+".transform.scale");
  if(a.transform.scale.some(x=>x<=0))fail(p+".transform.scale values must be positive");
  if(!a.quality||!Number.isSafeInteger(a.quality.triangles)||a.quality.triangles<0||!Number.isSafeInteger(a.quality.maxTextureDimension)||a.quality.maxTextureDimension<0)fail(p+".quality requires non-negative triangle and texture budgets");
 }
 if(m.budgets){for(const k of ["maxTriangles","maxTextureDimension","maxAssets"])if(m.budgets[k]!==undefined&&(!Number.isSafeInteger(m.budgets[k])||m.budgets[k]<0))fail("budgets."+k+" must be a non-negative integer");}
 return m;
}
export function buildWorldAssetPlan(manifest){
 validateWorldAssetManifest(manifest);
 return [...manifest.assets].sort((a,b)=>(a.order??0)-(b.order??0)||a.id.localeCompare(b.id)).map(a=>({id:a.id,kind:a.kind,uri:a.uri,format:a.format,transform:{position:[...a.transform.position],rotation:[...a.transform.rotation],scale:[...a.transform.scale]},sha256:a.provenance.sha256}));
}
export function assessWorldAssetBudget(manifest){
 validateWorldAssetManifest(manifest);
 const totals=manifest.assets.reduce((s,a)=>({triangles:s.triangles+a.quality.triangles,maxTextureDimension:Math.max(s.maxTextureDimension,a.quality.maxTextureDimension)}),{triangles:0,maxTextureDimension:0});
 const limits=manifest.budgets||{},checks={assetCount:manifest.assets.length<=(limits.maxAssets??Number.MAX_SAFE_INTEGER),triangles:totals.triangles<=(limits.maxTriangles??Number.MAX_SAFE_INTEGER),textureDimension:totals.maxTextureDimension<=(limits.maxTextureDimension??Number.MAX_SAFE_INTEGER)};
 return {worldId:manifest.worldId,assetCount:manifest.assets.length,...totals,checks,passed:Object.values(checks).every(Boolean)};
}
