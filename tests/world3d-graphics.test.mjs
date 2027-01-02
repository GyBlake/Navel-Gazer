import {createVerifiedAssetByteCache} from '../app/world3d-assets.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {REGIONS} from '../app/world-runtime.mjs';
import {GRAPHICS_RUBRIC,QUALITY_PROFILES,WORLD_VISUALS,selectGraphicsProfile,graphicsCoverage,terrainHeight,computeFrameBudget,deviceFrameTarget,createFrameMeasurement,createGpuParticleField,createSpatialInstanceBatches,applyDistanceDetail} from '../app/world3d-graphics.mjs';
import {buildWorldEnvironment} from '../app/world3d-environment.mjs';
import {buildCompanionEmbodiment} from '../app/world3d-companions.mjs';
test('Nine canonical worlds have distinct visual contracts and all named rubric entries have tier status',()=>{
 assert.deepEqual(Object.keys(WORLD_VISUALS).sort(),REGIONS.map(r=>r.id).sort());
 assert.equal(new Set(Object.values(WORLD_VISUALS).map(v=>v.architecture)).size,9);
 assert.equal(GRAPHICS_RUBRIC.length,18);
 for(const profile of Object.values(QUALITY_PROFILES))assert.equal(Object.keys(graphicsCoverage(profile)).length,18);
});
test('Adaptive startup protects software and small displays; cinematic is opt-in',()=>{
 assert.equal(selectGraphicsProfile({software:true,requested:'cinematic'}).id,'lightweight');
 assert.equal(selectGraphicsProfile({width:390,requested:'cinematic'}).id,'lightweight');
 assert.equal(selectGraphicsProfile({}).id,'balanced');
 assert.equal(selectGraphicsProfile({requested:'cinematic'}).id,'cinematic');
 assert.equal(graphicsCoverage(QUALITY_PROFILES.lightweight).screenSpaceReflections,'QUALITY_GATED');
 assert.equal(computeFrameBudget(QUALITY_PROFILES.lightweight,{}).status,'UNMEASURED');
 assert.equal(computeFrameBudget(QUALITY_PROFILES.lightweight,{fps:2,drawCalls:1,triangles:1,textureCount:1}).status,'FAIL');
});
test('Eight shared generated environments supply real geometry, textured materials, particles and water',()=>{
 for(const id of Object.keys(WORLD_VISUALS).filter(id=>id!=='commons')){
  const root=new T.Group();const env=buildWorldEnvironment(root,T,id,QUALITY_PROFILES.lightweight);env.update(.04,3);
  assert.ok(root.getObjectByName('ridged-terrain').material.map.isDataTexture,id);
  assert.ok(root.getObjectByName('particle-simulation').isPoints,id);
  assert.ok(root.getObjectByName('ocean-spectrum-resonance-basin').isMesh,id);
  const batches=[];root.traverse(o=>{if(o.isInstancedMesh)batches.push(o);});assert.ok(batches.length>=4,id);
 }
 assert.equal(terrainHeight(20,30,7),terrainHeight(20,30,7));
});
test('Both procedural companion stand-ins instantiate and update without activating agent permissions',()=>{
 const c=buildCompanionEmbodiment(T,QUALITY_PROFILES.lightweight);assert.ok(c.root.getObjectByName('siren-embodiment'));assert.ok(c.root.getObjectByName('ptolo-companion'));const previous=c.ptolo.position.clone();c.update(.1,4);assert.notDeepEqual(c.ptolo.position.toArray(),previous.toArray());assert.ok(!buildCompanionEmbodiment(T,QUALITY_PROFILES.lightweight,{includePtolo:false}).root.getObjectByName('ptolo-companion'));
});

test('Physical-device performance targets are independent of the selected graphics tier',()=>{
 const p=QUALITY_PROFILES.lightweight;
 assert.equal(deviceFrameTarget({width:390}),30);assert.equal(deviceFrameTarget({width:1440}),60);assert.equal(deviceFrameTarget({width:1200,coarsePointer:true}),30);
 const base={drawCalls:100,triangles:10000,textureCount:5,targetFps:60};
 assert.equal(computeFrameBudget(p,{...base,fps:59.99,p95FrameMs:16}).status,'FAIL');
 assert.equal(computeFrameBudget(p,{...base,fps:60,p95FrameMs:30}).status,'FAIL');
 assert.equal(computeFrameBudget(p,{...base,fps:60}).status,'UNMEASURED');
 assert.equal(computeFrameBudget(p,{...base,fps:60,p95FrameMs:17}).status,'PASS');
 assert.equal(computeFrameBudget(p,{...base,fps:30,targetFps:30,p95FrameMs:33.5}).status,'PASS');
});
test('Frame measurement uses presentation intervals, p95 stutter and peak counts',()=>{
 const meter=createFrameMeasurement({windowMs:1000});let result=null;
 for(let i=0;i<=60;i++){result=meter.record({now:i*1000/60,drawCalls:i===30?800:80,triangles:i===15?500000:50000,textureCount:9})??result;}
 assert.ok(Math.abs(result.fps-60)<1e-10);assert.equal(result.drawCalls,800);assert.equal(result.triangles,500000);assert.ok(result.p95FrameMs<17);
 assert.equal(computeFrameBudget(QUALITY_PROFILES.lightweight,{...result,targetFps:60}).status,'FAIL');
 meter.reset();assert.equal(meter.record({now:100000,drawCalls:1,triangles:1,textureCount:1}),null);
 assert.throws(()=>meter.record({now:100000,drawCalls:1,triangles:1,textureCount:1}),/increase/);
});
test('Particle simulation advances GPU uniform without uploading instance positions',()=>{
 const {points,update}=createGpuParticleField(T,{positions:new Float32Array([1,2,3,4,5,6]),speeds:new Float32Array([.2,.3]),bottom:-1,span:23});
 const position=points.geometry.attributes.position,original=[...position.array],version=position.version;
 update(30);assert.equal(points.material.uniforms.uTime.value,30);assert.deepEqual([...position.array],original);assert.equal(position.version,version);
 assert.equal(points.userData.particleBackend,'GPU_VERTEX_SHADER');assert.ok(points.geometry.boundingSphere.radius>0);
});
test('Spatial batches retain all instances and hide only distant decorative detail',()=>{
 const root=new T.Group(),transforms=Array.from({length:200},(_,i)=>({p:[(i%20)*10,0,Math.floor(i/20)*10],s:[1,1,1]}));
 const batches=createSpatialInstanceBatches(T,root,new T.BoxGeometry(),new T.MeshStandardMaterial(),transforms,'windows',{detailDistance:45});
 assert.ok(batches.length>1);assert.equal(batches.reduce((n,b)=>n+b.count,0),200);
 assert.ok(batches.every(b=>b.boundingSphere&&b.frustumCulled&&!b.castShadow));
 applyDistanceDetail(batches,new T.Vector3(0,0,0));assert.ok(batches.some(b=>b.visible)&&batches.some(b=>!b.visible));
 applyDistanceDetail(batches,new T.Vector3(190,0,90));assert.ok(batches.at(-1).visible);
});

test('verified byte cache is bounded, least-recently-used and never shares mutable buffers',()=>{
 const c=createVerifiedAssetByteCache({maxBytes:8,maxEntries:2}),a=new Uint8Array([1,2,3,4]).buffer;
 assert.equal(c.set('a',a),true);new Uint8Array(a)[0]=9;assert.equal(new Uint8Array(c.get('a'))[0],1);
 const copy=c.get('a');new Uint8Array(copy)[0]=8;assert.equal(new Uint8Array(c.get('a'))[0],1);
 c.set('b',new ArrayBuffer(4));c.get('a');c.set('c',new ArrayBuffer(4));assert.equal(c.get('b'),null);assert.ok(c.get('a'));assert.equal(c.snapshot().bytes,8);assert.equal(c.set('large',new ArrayBuffer(9)),false);
});
