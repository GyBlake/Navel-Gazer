import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createWorld3DState,createAvatar,resolveWorld3DEntry,selectWorld3DQuality} from '../app/world3d-runtime.mjs';
const read = path => readFile(new URL('../'+path, import.meta.url), 'utf8');

test('website exposes direct Harbor entry and resolves Three.js addon imports', async () => {
  const [landing,page] = await Promise.all([read('website/index.html'),read('app/world3d.html')]);
  assert.match(landing,/\/world3d\.html\?world=shamayim-harbor&amp;preview=1/);
  assert.match(page, /<script type="importmap">/);
  assert.match(page, /"three":"https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.180\.0\/build\/three\.module\.js"/);
  assert.match(page, /import\('\/world3d\.mjs'\)\.catch/);
  assert.match(page, /href="\/world\.html"/);
});

test('fresh preview enters Harbor without mutating the frozen agent or requiring an avatar', () => {
  const {previewOnly,state}=resolveWorld3DEntry({search:'?world=shamayim-harbor&preview=1'});
  assert.equal(previewOnly,true);
  assert.equal(state.currentRegionId,'commons');
  assert.equal(state.agent.primaryDomain,'commons');
  assert.equal(state.avatar,null);
  assert.ok(Object.isFrozen(state.agent));
});

test('preview ignores saved identity and leaves it byte-for-byte unchanged', () => {
  const saved=createWorld3DState({avatar:createAvatar({name:'Existing visitor'})});
  const before=JSON.stringify(saved);
  const {state}=resolveWorld3DEntry({search:'?world=shamayim-harbor&preview=1',saved});
  assert.equal(state.avatar,null);
  assert.equal(state.currentRegionId,'commons');
  assert.equal(JSON.stringify(saved),before);
  assert.equal(resolveWorld3DEntry({search:'',saved}).state,saved);
  assert.equal(resolveWorld3DEntry({search:'?world=shamayim-harbor',saved}).state.avatar,saved.avatar);
});

test('public and local surfaces contain identical reviewed world modules and Atlas',async()=>{
  const names=['world3d.html','world3d.css','world3d.mjs','world3d-shamayim.mjs','world3d-expansion.mjs','world-runtime.mjs','world3d-runtime.mjs','world.html','world.mjs','world.css'];
  for(const name of names)assert.equal(await read('website/'+name),await read('app/'+name),name);
  const runtime=await read('app/world3d.mjs');
  assert.match(runtime,/function save\(\)\{if\(previewOnly\)return;/);
  assert.match(runtime,/if\(state\.avatar&&!previewOnly\)avatarMesh\(\)/);
  assert.match(runtime,/hidden=Boolean\(state\.avatar\)\|\|previewOnly/);
  assert.match(runtime,/SSRPass/);
  assert.match(await read('app/world3d-shamayim.mjs'),/world3d-expansion\.mjs/);
});

test('Harbor development branch alone opts out of Git auto-deployment',async()=>{
  const {git}=JSON.parse(await read('vercel.json'));
  assert.deepEqual(git.deploymentEnabled,{'feat/shamayim-harbor-visual-upgrade-20261220':false});
});

test('default Harbor preview uses conservative direct rendering, while capable desktops may request high quality',()=>{
  assert.equal(selectWorld3DQuality({previewOnly:true}),'lightweight');
  assert.equal(selectWorld3DQuality({previewOnly:true,requestedQuality:'high'}),'high');
  assert.equal(selectWorld3DQuality({previewOnly:true,requestedQuality:'high',compactDevice:true}),'lightweight');
  assert.equal(selectWorld3DQuality({}),'high');
});
