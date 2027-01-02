import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = path => readFile(new URL('../'+path, import.meta.url), 'utf8');

test('website exposes a direct Shamayim Harbor entry point', async () => {
  const [landing, page] = await Promise.all([read('website/index.html'), read('website/world3d.html')]);
  assert.match(landing, /\/world3d\.html\?world=shamayim-harbor&amp;preview=1/);
  assert.match(page, /<title>Nexus \| Nine Semantic Worlds<\/title>/);
  assert.match(page, /href="\/world3d\.css"/);
  assert.match(page, /src="\/world3d\.mjs"/);
});

test('direct preview opens Harbor without requiring or following a saved avatar', async () => {
  const runtime = await read('website/world3d.mjs');
  assert.match(runtime, /params.get\('world'\)==='shamayim-harbor'\?'commons'/);
  assert.match(runtime, /previewOnly=new URLSearchParams\(location\.search\)\.get\('preview'\)==='1'/);
  assert.match(runtime, /if\(state\.avatar&&!previewOnly\)avatarMesh\(\)/);
  assert.match(runtime, /if\(!avatar\|\|previewOnly\)return;/);
  assert.match(runtime, /if\(previewOnly\)previewCamera\(\)/);
  assert.match(runtime, /hidden=Boolean\(state\.avatar\)\|\|previewOnly/);
});

test('website preview bundles every runtime module it imports', async () => {
  const names = ['world3d-shamayim.mjs', 'world-runtime.mjs', 'world3d-runtime.mjs'];
  for (const name of names) {
    const [app, website] = await Promise.all([read('app/'+name), read('website/'+name)]);
    assert.equal(website, app, name+' must be the same reviewed runtime module');
  }
  const runtime = await read('website/world3d.mjs');
  for (const name of names) assert.ok(runtime.includes("'./"+name+"'"), 'missing '+name+' import');
});

test('every Nexus domain uses an authored landmark module in app and website builds', async () => {
  const [app, website, runtime, preview] = await Promise.all([
    read('app/world3d-domains.mjs'),
    read('website/world3d-domains.mjs'),
    read('app/world3d.mjs'),
    read('website/world3d.mjs')
  ]);
  assert.equal(website, app, 'website domain module must match reviewed app module');
  for (const id of ['agora','forge','market','archive','athenaeum','observatory','workshop']) {
    assert.ok(app.includes(id+':{name:'), 'missing authored landmark '+id);
  }
  assert.ok(runtime.includes('buildDomainLandmark(realm,THREE,id,material,sprite)'), 'app runtime does not build authored landmarks');
  assert.ok(preview.includes('buildDomainLandmark(realm,THREE,id,material,sprite)'), 'website preview does not build authored landmarks');
});

test('public and local Nexus runtimes share identical reviewed code, with separate import maps',async()=>{
 for(const name of ['world3d.mjs','world3d-assets.mjs','world3d-rings.mjs','world3d-expansion.mjs','world3d-graphics.mjs','world3d-environment.mjs','world3d-companions.mjs','world3d-art.mjs','world3d-private-companion.mjs','world3d.css','world.html','world.mjs','world.css']){
  assert.equal(await read('website/'+name),await read('app/'+name),name);
 }
 assert.match(await read('app/world3d.html'),/\/vendor\/three\/build\/three.module.js/);
 assert.match(await read('website/world3d.html'),/https:\/\/cdn.jsdelivr.net\/npm\/three@0.180.0/);
 assert.match(await read('website/world3d.mjs'),/if\(!previewOnly\)\{\s*try\{\s*const raw=localStorage.getItem/);
});
