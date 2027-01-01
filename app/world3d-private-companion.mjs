// A user-selected GLB is kept in memory only. No uploads, storage, seed export
// or third-party model generation. Existing lifecycle/permission state is untouched.
import {LoadingManager,Box3,Vector3,Group,AnimationMixer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {inspectGlb} from '../src/world-assets/glb.mjs';
export const PRIVATE_COMPANION_LIMITS=Object.freeze({bytes:20*1024*1024,triangles:150000,nodes:1500,instances:1800});
export function inspectPrivateCompanion(bytes){
 const report=inspectGlb(bytes,{maxBytes:PRIVATE_COMPANION_LIMITS.bytes});
 if(report.triangleCount<1||report.triangleCount>PRIVATE_COMPANION_LIMITS.triangles)throw Error('Companion geometry exceeds the supported triangle budget or is empty');
 if(report.nodeCount>PRIVATE_COMPANION_LIMITS.nodes||report.instanceCount>PRIVATE_COMPANION_LIMITS.instances)throw Error('Companion scene exceeds the supported node or instance budget');
 for(const e of report.extensionsRequired)if(!/^KHR_materials_[A-Za-z0-9_]+$|^KHR_texture_transform$|^KHR_mesh_quantization$|^EXT_mesh_gpu_instancing$/.test(e))throw Error('Companion requires an unsupported extension');
 return report;
}
export async function loadPrivateCompanion(bytes){
 const report=inspectPrivateCompanion(bytes),manager=new LoadingManager();
 manager.setURLModifier(uri=>{if(uri.startsWith('blob:')||uri.startsWith('data:'))return uri;throw Error('External companion resource blocked');});
 const loader=new GLTFLoader(manager),gltf=await new Promise((resolve,reject)=>loader.parse(bytes,'',resolve,reject));
 const bounds=new Box3().setFromObject(gltf.scene),size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
 if(!Number.isFinite(size.y)||size.y<.05||size.y>1000)throw Error('Companion model has invalid vertical bounds');
 const pivot=new Group();pivot.name='private-companion-model';pivot.add(gltf.scene);
 const scale=2.38/size.y;gltf.scene.scale.multiplyScalar(scale);gltf.scene.position.sub(new Vector3(center.x,bounds.min.y,center.z).multiplyScalar(scale));
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const clip=gltf.animations.find(c=>/idle|rest|stand/i.test(c.name))??null;
 const mixer=clip?new AnimationMixer(gltf.scene):null;if(mixer)mixer.clipAction(clip).play();
 return {pivot,report,mixer,animated:Boolean(mixer)};
}
