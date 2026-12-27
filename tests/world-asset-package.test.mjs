import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyAssetPackage} from '../src/world-assets/package.mjs';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const utf8=value=>new TextEncoder().encode(value);
const gltf=(uri='mesh.bin')=>utf8(JSON.stringify({asset:{version:'2.0'},buffers:[{uri,byteLength:4}],scenes:[{nodes:[]}]}));
function makeGlb(){
 const json=utf8(JSON.stringify({asset:{version:'2.0'},scenes:[{nodes:[]}]})),padded=(json.length+3)&~3,bytes=new Uint8Array(20+padded),view=new DataView(bytes.buffer);
 view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,bytes.length,true);view.setUint32(12,padded,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20);bytes.set(json,20);return bytes;
}
test('verifies GLB package bytes before a loader can consume them',async()=>{
 const data=makeGlb(),asset={id:'harbor-asset',format:'glb',uri:'/assets/harbor.glb',sha256:digest(data)};
 const result=await verifyAssetPackage(asset,{readBytes:async()=>data,digest});
 assert.equal(result.valid,true);assert.equal(result.format,'glb');assert.equal(result.dependencyCount,0);
});
test('verifies glTF JSON and every declared external dependency',async()=>{
 const main=gltf(),mesh=utf8('mesh'),asset={id:'harbor-model',format:'gltf',uri:'/assets/harbor.gltf',sha256:digest(main),dependencies:[{uri:'mesh.bin',sha256:digest(mesh)}]};
 const files=new Map([[asset.uri,main],['mesh.bin',mesh]]);
 const result=await verifyAssetPackage(asset,{readBytes:async uri=>files.get(uri),digest});
 assert.equal(result.dependencyCount,1);
});
test('rejects missing, extra, or tampered glTF dependencies',async()=>{
 const main=gltf(),mesh=utf8('mesh'),base={id:'model',format:'gltf',uri:'/model.gltf',sha256:digest(main)};
 await assert.rejects(()=>verifyAssetPackage(base,{readBytes:async()=>main,digest}),/Missing SHA-256/);
 const wrong={...base,dependencies:[{uri:'mesh.bin',sha256:'0'.repeat(64)}]};
 await assert.rejects(()=>verifyAssetPackage(wrong,{readBytes:async uri=>uri==='/model.gltf'?main:mesh,digest}),/mismatch/);
 const extra={...base,dependencies:[{uri:'mesh.bin',sha256:digest(mesh)},{uri:'unused.bin',sha256:digest(mesh)}]};
 await assert.rejects(()=>verifyAssetPackage(extra,{readBytes:async uri=>uri==='/model.gltf'?main:mesh,digest}),/not referenced/);
});
test('rejects unsafe dependency paths and unsupported glTF versions',async()=>{
 const unsafe=gltf('../mesh.bin'),asset={id:'bad',format:'gltf',uri:'/bad.gltf',sha256:digest(unsafe)};
 await assert.rejects(()=>verifyAssetPackage(asset,{readBytes:async()=>unsafe,digest}),/unsafe path/);
 const invalid=utf8(JSON.stringify({asset:{version:'1.0'}}));
 await assert.rejects(()=>verifyAssetPackage({...asset,sha256:digest(invalid)},{readBytes:async()=>invalid,digest}),/version 2.0/);
});
test('rejects asset hash mismatch and unsupported binary format',async()=>{
 const data=makeGlb(),asset={id:'bad',format:'glb',uri:'/bad.glb',sha256:'f'.repeat(64)};
 await assert.rejects(()=>verifyAssetPackage(asset,{readBytes:async()=>data,digest}),/SHA-256 mismatch/);
 await assert.rejects(()=>verifyAssetPackage({...asset,format:'obj'},{readBytes:async()=>data,digest}),/format must be glb or gltf/);
});

import {assembleWorldScene} from '../src/world-assets/assemble.mjs';
test('scene assembly verifies authored assets before invoking the loader',async()=>{
 const scene={children:[],add(node){this.children.push(node);}},asset={id:'verified-model',format:'glb',uri:'/model.glb',sha256:'a'.repeat(64),license:{spdx:'CC0-1.0'},provenance:{source:'test fixture',creator:'test',createdAt:'2026-12-27T00:00:00.000Z'}};
 const manifest={schema:'nexus.world-manifest.v1',world:{id:'test-world',name:'Test',domainId:'commons',revision:1,units:'meters',coordinateSystem:'right-handed-y-up',spawn:{x:0,y:0,z:0}},assets:[asset],placements:[{id:'model-slot',assetId:asset.id,transform:{position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0},scale:{x:1,y:1,z:1}}}],qualityBudgets:{maxDrawCalls:10,maxTriangles:100,maxTextureBytes:1000,maxFrameTimeMs:33},provenance:{source:'test',createdAt:'2026-12-27T00:00:00.000Z'}};
 let loaded=false;await assert.rejects(()=>assembleWorldScene(manifest,{scene,verifyAsset:async()=>({valid:false}),loadAsset:async()=>{loaded=true;return {};},createProcedural:async()=>({})}),/integrity verifier/);assert.equal(loaded,false);
 const result=await assembleWorldScene(manifest,{scene,verifyAsset:async()=>({valid:true}),loadAsset:async()=>({}),createProcedural:async()=>({})});assert.equal(result.assembled[0].source,'glb');
});
