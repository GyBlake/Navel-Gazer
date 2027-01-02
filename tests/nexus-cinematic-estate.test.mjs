import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {WORLD_VISUALS,QUALITY_PROFILES} from '../app/world3d-graphics.mjs';
import {WORLD_ART,buildArtLandscape,buildArtSky,artTerrainHeight} from '../app/world3d-art.mjs';
import {validateWorldAssetManifest,assessWorldAssetBudget} from '../src/world-assets.mjs';
import {validateWorldManifest} from '../src/world-assets/manifest.mjs';
import {inspectGlb} from '../src/world-assets/glb.mjs';
import {inspectPrivateCompanion,loadPrivateCompanion} from '../app/world3d-private-companion.mjs';
import {createCinemaSwarmWorldSeed,regionById} from '../app/world3d-runtime.mjs';
const read=p=>readFile(new URL('../'+p,import.meta.url));
const load=p=>read(p).then(x=>JSON.parse(x));
const all=Object.keys(WORLD_VISUALS);
test('All nine estates have byte-pinned nonempty authored models with actual triangle counts, local/public mirrors and package manifests',async()=>{
 const hashes=new Set();
 for(const id of all){
  const world=id==='commons'?'shamayim-harbor':id,path='assets/worlds/'+world+'/manifest.json',raw=await read(path),m=validateWorldAssetManifest(JSON.parse(raw));assert.ok(raw.equals(await read('website/'+path)),id);
  assert.equal(assessWorldAssetBudget(m).passed,true,id);assert.equal(m.revision,2);assert.equal(m.assets.length,1);
  const a=m.assets[0],p=a.uri.slice(1),bytes=await read(p),hash=createHash('sha256').update(bytes).digest('hex'),inspection=inspectGlb(bytes);
  assert.equal(hash,a.provenance.sha256,id);hashes.add(hash);assert.equal(inspection.triangleCount,a.quality.triangles,id);assert.ok(inspection.triangleCount>1000&&inspection.triangleCount<60000,id);assert.ok(bytes.equals(await read('website/'+p)),id);
  const manifest=await load('worlds/'+world+'/world.manifest.json');assert.equal(validateWorldManifest(manifest).valid,true,id);assert.equal(manifest.assets[0].sha256,hash,id);assert.ok(manifest.placements.some(x=>x.assetId===a.id&&x.proceduralFallback),id);
  const seed=createCinemaSwarmWorldSeed(regionById(id));assert.equal(seed.metadata.assetManifest.uri,'/'+path);assert.equal(seed.metadata.assetManifest.revision,m.revision);
 }
 assert.equal(hashes.size,9);
});
test('GLTFLoader independently parses and reconstructs all nine binary models with instanced geometry',async()=>{
 for(const id of all){const world=id==='commons'?'shamayim-harbor':id,bytes=await read('assets/worlds/'+world+'/signature-landmark.glb');
  const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),g=await new GLTFLoader().parseAsync(buffer,'');
  const b=new T.Box3().setFromObject(g.scene),size=b.getSize(new T.Vector3());assert.ok(size.x>4&&size.y>1&&size.z>4,id);
  let count=0,triangles=0;g.scene.traverse(o=>{if(o.isMesh){count++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});
  assert.ok(count>4&&count<50,id);assert.equal(triangles,inspectGlb(bytes).triangleCount,id);
 }
});
test('All nine art-directed landscapes have a distinct landform, bounded instanced models and sky',()=>{
 assert.deepEqual(Object.keys(WORLD_ART).sort(),all.sort());assert.equal(new Set(Object.values(WORLD_ART).map(s=>s.landform)).size,9);
 for(const id of all){const root=new T.Group(),world=buildArtLandscape(root,T,id,QUALITY_PROFILES.lightweight),sky=buildArtSky(root,T,id,QUALITY_PROFILES.lightweight);
  assert.ok(world.getObjectByName('layered-mountain-silhouette').isInstancedMesh,id);assert.equal(sky.sky.name,'art-directed-gradient-sky');sky.update(2);assert.equal(sky.sky.material.uniforms.time.value,2);
  assert.ok(Number.isFinite(artTerrainHeight(id,55,-38,0)));
 }
});
test('Private model path inspects bytes, loads locally and rejects empty or malformed files',async()=>{
 const data=await read('assets/worlds/gate/signature-landmark.glb'),bytes=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
 assert.ok(inspectPrivateCompanion(bytes).triangleCount>0);
 const loaded=await loadPrivateCompanion(bytes);assert.equal(loaded.pivot.name,'private-companion-model');assert.equal(loaded.animated,false);
 assert.throws(()=>inspectPrivateCompanion(new Uint8Array(24)),/magic/);
});
