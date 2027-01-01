export const WORLD_MANIFEST_SCHEMA = 'nexus.world-manifest.v1';
const ID = /^[a-z0-9][a-z0-9._:-]{0,127}$/i;
const HASH = /^[a-f0-9]{64}$/i;
const SPDX = /^[A-Za-z0-9][A-Za-z0-9.+-]*$/;
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const nonempty = v => typeof v === 'string' && Boolean(v.trim());
const finite = v => typeof v === 'number' && Number.isFinite(v);
const vector = v => object(v) && ['x','y','z'].every(k => finite(v[k]));
export function validateWorldManifest(manifest) {
 const errors=[]; const add=(path,message)=>errors.push({path,message});
 if(!object(manifest)) return {valid:false,errors:[{path:'$',message:'manifest must be an object'}]};
 if(manifest.schema!==WORLD_MANIFEST_SCHEMA)add('schema','unsupported world manifest schema');
 const world=manifest.world;
 if(!object(world))add('world','world must be an object'); else {
  if(!nonempty(world.id)||!ID.test(world.id))add('world.id','must be a stable identifier');
  if(!nonempty(world.name))add('world.name','must be a non-empty string');
  if(!nonempty(world.domainId))add('world.domainId','must be a non-empty string');
  if(!Number.isSafeInteger(world.revision)||world.revision<1)add('world.revision','must be a positive integer');
  if(world.units!=='meters')add('world.units','must be meters');
  if(world.coordinateSystem!=='right-handed-y-up')add('world.coordinateSystem','must be right-handed-y-up');
  if(!vector(world.spawn))add('world.spawn','must contain finite x, y, z coordinates');
 }
 if(!Array.isArray(manifest.assets))add('assets','assets must be an array');
 if(!Array.isArray(manifest.placements))add('placements','placements must be an array');
 const assetIds=new Set();
 if(Array.isArray(manifest.assets))manifest.assets.forEach((asset,i)=>{
  const p='assets['+i+']'; if(!object(asset))return add(p,'asset must be an object');
  if(!nonempty(asset.id)||!ID.test(asset.id))add(p+'.id','must be a stable identifier'); else if(assetIds.has(asset.id))add(p+'.id','duplicate asset id'); else assetIds.add(asset.id);
  if(asset.format!=='glb'&&asset.format!=='gltf')add(p+'.format','must be glb or gltf');
  if(!nonempty(asset.uri)||!/^(https:\/\/|\/|\.\/)/.test(asset.uri))add(p+'.uri','must be an HTTPS or package-relative asset URI');
  if(!HASH.test(asset.sha256||''))add(p+'.sha256','must be a SHA-256 hex digest');
  if(!object(asset.license)||!nonempty(asset.license.spdx)||!SPDX.test(asset.license.spdx))add(p+'.license','must include an SPDX license identifier');
  if(!object(asset.provenance)||!nonempty(asset.provenance.source)||!nonempty(asset.provenance.creator)||!nonempty(asset.provenance.createdAt))add(p+'.provenance','must include source, creator, and createdAt');
  if(asset.provenance?.createdAt&&Number.isNaN(Date.parse(asset.provenance.createdAt)))add(p+'.provenance.createdAt','must be an ISO date');
  if(asset.triangleCount!==undefined&&(!Number.isSafeInteger(asset.triangleCount)||asset.triangleCount<0))add(p+'.triangleCount','must be a non-negative integer');
 });
 const placementIds=new Set();
 if(Array.isArray(manifest.placements))manifest.placements.forEach((placement,i)=>{
  const p='placements['+i+']';if(!object(placement))return add(p,'placement must be an object');
  if(!nonempty(placement.id)||!ID.test(placement.id))add(p+'.id','must be a stable identifier');else if(placementIds.has(placement.id))add(p+'.id','duplicate placement id');else placementIds.add(placement.id);
  if(!vector(placement.transform?.position)||!vector(placement.transform?.rotation)||!vector(placement.transform?.scale))add(p+'.transform','must define finite position, rotation, and scale vectors');
  if(placement.assetId&&!assetIds.has(placement.assetId))add(p+'.assetId','references an unknown asset');
  if(!placement.assetId&&(!nonempty(placement.procedural?.factory)||!object(placement.procedural?.parameters)))add(p+'.procedural','must define an explicit procedural fallback when assetId is absent');
  if(placement.quality?.triangleBudget!==undefined&&(!Number.isSafeInteger(placement.quality.triangleBudget)||placement.quality.triangleBudget<0))add(p+'.quality.triangleBudget','must be a non-negative integer');
 });
 if(!object(manifest.qualityBudgets))add('qualityBudgets','qualityBudgets must be an object');else for(const key of ['maxDrawCalls','maxTriangles','maxTextureBytes','maxFrameTimeMs'])if(!finite(manifest.qualityBudgets[key])||manifest.qualityBudgets[key]<=0)add('qualityBudgets.'+key,'must be a positive finite number');
 if(!object(manifest.provenance)||!nonempty(manifest.provenance.source)||!nonempty(manifest.provenance.createdAt))add('provenance','must include source and createdAt');
 return {valid:errors.length===0,errors};
}
export function assertWorldManifest(manifest){const result=validateWorldManifest(manifest);if(!result.valid)throw new TypeError('Invalid world manifest: '+result.errors.map(e=>e.path+' '+e.message).join('; '));return manifest;}
