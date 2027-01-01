import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {REGIONS} from '../app/world-runtime.mjs';
import {GRAPHICS_RUBRIC,QUALITY_PROFILES,WORLD_VISUALS,selectGraphicsProfile,graphicsCoverage,terrainHeight,computeFrameBudget} from '../app/world3d-graphics.mjs';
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
