import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateWorldManifest,assertWorldManifest} from '../src/world-assets/manifest.mjs';
import {inspectGlb} from '../src/world-assets/glb.mjs';
import {assembleWorldScene,evaluateWorldPerformance} from '../src/world-assets/assemble.mjs';
const manifest=JSON.parse(await readFile(new URL('../worlds/shamayim-harbor/world.manifest.json',import.meta.url),'utf8'));
test('Shamayim Harbor manifest validates with explicit procedural coverage',()=>{assert.deepEqual(validateWorldManifest(manifest),{valid:true,errors:[]});assert.equal(manifest.placements.length,5);});
test('manifest rejects duplicate placement ids and invalid transforms',()=>{const bad=structuredClone(manifest);bad.placements[1].id=bad.placements[0].id;bad.placements[2].transform.position.x=Infinity;assert.equal(validateWorldManifest(bad).valid,false);});
test('manifest rejects unlicensed GLB assets and dangling references',()=>{const bad=structuredClone(manifest);bad.assets=[{id:'dolphin',format:'glb',uri:'/assets/dolphin.glb',sha256:'a'.repeat(64),license:{},provenance:{}}];bad.placements[0].assetId='missing';assert.equal(validateWorldManifest(bad).valid,false);});
test('assertWorldManifest throws actionable validation detail',()=>{assert.throws(()=>assertWorldManifest({}),/Invalid world manifest/);});
test('GLB inspector accepts a minimal valid v2 container',()=>{const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0'},scenes:[{nodes:[]}]}));const padded=(json.length+3)&~3,bytes=new Uint8Array(20+padded),view=new DataView(bytes.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,bytes.length,true);view.setUint32(12,padded,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20);bytes.set(json,20);assert.equal(inspectGlb(bytes).valid,true);});
test('GLB inspector rejects malformed magic and external buffers',()=>{assert.throws(()=>inspectGlb(new Uint8Array(24)),/magic/);const json=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0'},buffers:[{uri:'mesh.bin'}]}));const padded=(json.length+3)&~3,bytes=new Uint8Array(20+padded),v=new DataView(bytes.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,bytes.length,true);v.setUint32(12,padded,true);v.setUint32(16,0x4e4f534a,true);bytes.fill(32,20);bytes.set(json,20);assert.throws(()=>inspectGlb(bytes),/self-contained/);});
test('scene assembler resolves procedural placements without empty scene slots',async()=>{const scene={children:[],add(node){this.children.push(node);}};const result=await assembleWorldScene(manifest,{scene,loadAsset:async()=>({}),createProcedural:async(factory,parameters)=>({factory,parameters})});assert.equal(scene.children.length,manifest.placements.length);assert.equal(result.assembled[3].node.name,'crystalline-dolphin');assert.equal(result.diagnostics.length,0);});
test('performance QA reports pass, fail, and unmeasured distinctly',()=>{const budgets=manifest.qualityBudgets;assert.equal(evaluateWorldPerformance({drawCalls:100,triangles:10000,textureBytes:1000,frameTimeMs:16},budgets).status,'PASS');assert.equal(evaluateWorldPerformance({drawCalls:999,triangles:10000,textureBytes:1000,frameTimeMs:16},budgets).status,'FAIL');assert.equal(evaluateWorldPerformance({},budgets).status,'UNMEASURED');});

test('Shamayim Harbor manifest carries the expanded graphics rubric',()=>{
 const rubric=manifest.renderingRubric;
 assert.ok(rubric);
 for(const key of ['proceduralInstancing','emissiveBloom','volumetricLight','colorGrading','pbrTextures','clearCoat','planarReflection','pbrMaterials','ridgedFractalTerrain','proceduralFoliage','particleSimulation','proceduralCity','screenSpaceReflections','oceanWaveSpectrum','raymarchedVapor','volumetricClouds','godRays','anamorphic'])assert.ok(rubric[key],key+' rubric entry is required');
 assert.equal(rubric.proceduralInstancing.status,'IMPLEMENTED');
 assert.equal(rubric.emissiveBloom.technique,'UnrealBloomPass');
 assert.equal(rubric.volumetricLight.status,'IMPLEMENTED_APPROXIMATION');
 assert.equal(rubric.pbrTextures.maps.includes('roughness'),true);
 assert.equal(rubric.planarReflection.targetResolution,512);
});

test('expanded harbor rendering systems are explicitly classified by implementation fidelity',()=>{const r=manifest.renderingRubric;for(const key of ['ridgedFractalTerrain','proceduralFoliage','particleSimulation','proceduralCity','screenSpaceReflections','oceanWaveSpectrum','anamorphic'])assert.equal(r[key].status,'IMPLEMENTED',key);for(const key of ['raymarchedVapor','volumetricClouds','godRays'])assert.equal(r[key].status,'IMPLEMENTED_APPROXIMATION',key);assert.equal(manifest.world.revision,4);});
