// A user-selected GLB is kept in memory only. No uploads, storage, seed export
// or third-party model generation. Existing lifecycle/permission state is untouched.
import {LoadingManager,Box3,Vector3,Group,AnimationMixer,LoopOnce,LoopRepeat} from 'three';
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
// Private assets may offer articulation without granting permissions. Animation
// selection uses the imported clip names, with one-shot gestures returning to idle.
export function createCompanionAnimationController(root,clips){
 const mixer=clips.length?new AnimationMixer(root):null;
 const normalized=clip=>clip.name.trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');
 const idle=clips.find(c=>normalized(c)==='idle')??clips.find(c=>/^idle(?: |$)/.test(normalized(c)))??clips.find(c=>/^(?:rest|standing|stand)(?: |$)/.test(normalized(c)))??null;
 const walk=clips.find(c=>/^walk(?:ing)?$/.test(normalized(c)))??clips.find(c=>/^walk(?:ing)? in place$/.test(normalized(c)))??clips.find(c=>/^walk(?:ing)? (?:cycle|loop)$/.test(normalized(c)))??null;
 let current=null,disposed=false,moving=false,activeLoop=false;const fading=new Map(),fadeSeconds=.15;
 const play=(name,{loop=false}={})=>{
  const clip=clips.find(c=>c.name===name);if(!mixer||!clip||disposed)return false;
  const next=mixer.clipAction(clip),previous=current;
  if(previous===next)previous.stop();else if(previous){previous.fadeOut(fadeSeconds);fading.set(previous,mixer.time+fadeSeconds);}
  fading.delete(next);current=next;current.reset();if(previous&&previous!==next)current.fadeIn(fadeSeconds);
  activeLoop=loop;current.setLoop(loop?LoopRepeat:LoopOnce,loop?Infinity:1);current.clampWhenFinished=!loop;current.play();return true;
 };
 const rest=()=>{const clip=moving&&walk?walk:idle;if(clip)return play(clip.name,{loop:true});current?.stop();current=null;return false;};
 const setMoving=value=>{const next=Boolean(value&&walk);if(next===moving)return;moving=next;if(!current||activeLoop)rest();};
 const onFinish=e=>{if(e.action===current&&idle)rest();};
 if(mixer){mixer.addEventListener('finished',onFinish);rest();}
 return {mixer,update(dt){if(!mixer||disposed||!Number.isFinite(dt)||dt<0)return;mixer.update(dt);for(const [action,until] of fading)if(mixer.time>=until){if(action!==current)action.stop();fading.delete(action);}},clips:clips.map(c=>({name:c.name,duration:c.duration})),idle:idle?.name??null,walk:walk?.name??null,get current(){return current?.getClip().name??null;},play,rest,setMoving,
  dispose(){disposed=true;fading.clear();if(mixer){mixer.removeEventListener('finished',onFinish);mixer.stopAllAction();mixer.uncacheRoot(root);}}};
}
export function discoverCompanionExpressions(root){
 const targets=new Map(),overrides=new Map(),animationValues=new Map();let prepared=false;
 root.traverse(o=>{if(!o.isMesh||!o.morphTargetDictionary||!o.morphTargetInfluences)return;
  for(const [name,index] of Object.entries(o.morphTargetDictionary)){
   if(!Number.isInteger(index)||index<0||index>=o.morphTargetInfluences.length)continue;
   const list=targets.get(name)??[];list.push({mesh:o,index});targets.set(name,list);
  }
 });
 // Three's mixer may skip writes when a sampled value is unchanged. Restore
 // the last animation-owned value before each update, then override only the
 // manually adjusted channels. Reset returns to the actual clip value.
 const sample=name=>targets.get(name).map(({mesh,index})=>mesh.morphTargetInfluences[index]);
 const restore=name=>{const values=animationValues.get(name);if(values)targets.get(name).forEach(({mesh,index},i)=>{mesh.morphTargetInfluences[index]=values[i];});};
 const paint=(name,value)=>{for(const {mesh,index} of targets.get(name))mesh.morphTargetInfluences[index]=value;};
 const prepare=()=>{for(const name of overrides.keys())restore(name);prepared=true;};
 const apply=()=>{for(const [name,value] of overrides){if(prepared)animationValues.set(name,sample(name));paint(name,value);}prepared=false;};
 return {names:[...targets.keys()].slice(0,24),prepare,apply,
  set(name,value){if(!Number.isFinite(value)||!targets.has(name))return false;if(!overrides.has(name))animationValues.set(name,sample(name));const clamped=Math.max(0,Math.min(1,value));overrides.set(name,clamped);paint(name,clamped);return true;},
  get(name){return overrides.get(name)??null;},
  reset(){for(const name of overrides.keys())restore(name);overrides.clear();animationValues.clear();prepared=false;}};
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
 const expressions=discoverCompanionExpressions(gltf.scene),animation=createCompanionAnimationController(gltf.scene,gltf.animations);
 let skinnedMeshes=0;gltf.scene.traverse(o=>{if(o.isSkinnedMesh)skinnedMeshes++;});
 return {pivot,report,animation,expressions,update(dt){expressions.prepare();animation.update(dt);expressions.apply();},mixer:animation.mixer,animated:Boolean(animation.mixer),skinnedMeshes};
}
