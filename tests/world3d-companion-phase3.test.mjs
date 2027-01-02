import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCompanionAnimationController,discoverCompanionExpressions} from '../app/world3d-private-companion.mjs';
import {buildCompanionEmbodiment,batchRigidCompanionMeshes} from '../app/world3d-companions.mjs';
import {QUALITY_PROFILES} from '../app/world3d-graphics.mjs';
test('private visual animation control uses imported clips and returns gestures to idle',()=>{
 const root=new T.Group(),idle=new T.AnimationClip('Idle',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,0])]),greet=new T.AnimationClip('Greet',.5,[new T.NumberKeyframeTrack('.position[x]',[0,.5],[0,3])]);
 const walk=new T.AnimationClip('Walk',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,2])]);
 const controller=createCompanionAnimationController(root,[idle,greet,walk]);
 assert.equal(controller.idle,'Idle');assert.equal(controller.clips.length,3);assert.equal(controller.play('invalid'),false);
 assert.equal(controller.play('Greet'),true);controller.update(.25);assert.ok(root.position.x>1&&root.position.x<2);
 controller.update(.4);controller.update(.15);assert.ok(Math.abs(root.position.x)<1e-5);
 controller.setMoving(true);controller.update(.25);assert.ok(root.position.x>0);controller.setMoving(false);controller.update(.25);assert.ok(Math.abs(root.position.x)<1e-5);controller.dispose();assert.equal(controller.play('Idle'),false);
});
test('expression morph bindings clamp ranges, reject missing targets and set matching meshes',()=>{
 const root=new T.Group();for(let i=0;i<2;i++){const geo=new T.BoxGeometry(1,1,1),m=new T.Mesh(geo,new T.MeshBasicMaterial());m.morphTargetDictionary={Smile:0};m.morphTargetInfluences=[0];root.add(m);}
 const controls=discoverCompanionExpressions(root);assert.deepEqual(controls.names,['Smile']);assert.equal(controls.set('Smile',2),true);assert.ok(root.children.every(m=>m.morphTargetInfluences[0]===1));assert.equal(controls.set('Smile',NaN),false);assert.equal(controls.set('missing',1),false);
});
test('rigid batches preserve world geometry counts and do not flatten independently animated groups',()=>{
 for(const profile of Object.values(QUALITY_PROFILES)){
  const companion=buildCompanionEmbodiment(T,profile);assert.ok(companion.batching.after<=companion.batching.before*.4);
  assert.ok(companion.siren.children.filter(x=>x.isGroup).length>=4);companion.update(.033,1);assert.ok(companion.ptolo.rotation.y);
 }
 const scene=new T.Group(),material=new T.MeshBasicMaterial(),moving=new T.Mesh(new T.BoxGeometry(1,1,1),material);
 scene.add(moving,new T.Mesh(new T.BoxGeometry(1,1,1),material),new T.Mesh(new T.BoxGeometry(1,1,1),material));
 const count=o=>{let n=0;o.traverse(v=>{if(v.isMesh)n+=(v.geometry.index?.count??v.geometry.attributes.position.count)/3;});return n;};
 const n=count(scene);const r=batchRigidCompanionMeshes(T,scene,{exclude:new Set([moving])});
 assert.equal(r.before,3);assert.equal(r.after,2);assert.equal(count(scene),n);assert.ok(scene.children.includes(moving));
});
test('private rig crossfades between overlapping clip motions instead of snapping',()=>{
 const root=new T.Group(),idle=new T.AnimationClip('Idle',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,0])]),greet=new T.AnimationClip('Greet',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[6,6])]);
 const c=createCompanionAnimationController(root,[idle,greet]);c.update(.1);c.play('Greet');c.update(.075);assert.ok(root.position.x>0&&root.position.x<6);c.update(.1);assert.ok(root.position.x>5);c.dispose();
});

test('natural-language rig clip names select the correct resting and locomotion loops',()=>{
 const root=new T.Group(),clip=(name,n)=>new T.AnimationClip(name,1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[n,n])]);
 const c=createCompanionAnimationController(root,[clip('Gentle nod',1),clip('Idle breathing',0),clip('Walk in place',3),clip('Walk celebration',9)]);
 assert.equal(c.idle,'Idle breathing');assert.equal(c.walk,'Walk in place');assert.equal(c.current,c.idle);
 c.setMoving(true);c.update(.2);assert.equal(c.current,c.walk);assert.ok(Math.abs(root.position.x-3)<1e-6);c.setMoving(false);c.update(.2);assert.equal(c.current,c.idle);assert.ok(Math.abs(root.position.x)<1e-6);c.dispose();
});

test('manual expression override is reapplied after idle mixer and resets to clip control',()=>{
 const root=new T.Group();for(let i=0;i<2;i++){const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());m.name='Face'+i;m.morphTargetDictionary={Blink:0,Smile:1};m.morphTargetInfluences=[0,0];root.add(m);}
 const tracks=root.children.map(m=>new T.NumberKeyframeTrack(m.name+'.morphTargetInfluences[Smile]',[0,1],[.1,.1]));
 const e=discoverCompanionExpressions(root),a=createCompanionAnimationController(root,[new T.AnimationClip('Idle breathing',1,tracks)]);
 a.update(.1);e.set('Smile',.75);e.prepare();a.update(.1);e.apply();assert.ok(root.children.every(m=>Math.abs(m.morphTargetInfluences[1]-.75)<1e-6));
 e.reset();e.prepare();a.update(.1);e.apply();assert.ok(root.children.every(m=>Math.abs(m.morphTargetInfluences[1]-.1)<1e-6));assert.equal(e.get('Smile'),null);a.dispose();
});
