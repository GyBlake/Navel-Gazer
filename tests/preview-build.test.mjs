import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,access,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {assembleVercelPreview} from '../scripts/build-vercel-preview.mjs';
test('static deployment serves the pinned engine, scoped browser routes and all nine verified GLB estates', async t=>{
 const out=await mkdtemp(join(tmpdir(),'nexus-preview-test-'));t.after(()=>rm(out,{recursive:true,force:true}));
 await assembleVercelPreview(out);
 const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.equal(config.outputDirectory,'dist-preview');
 const html=await readFile(join(out,'world3d.html'),'utf8');
 assert.match(html, /Nexus \| Nine Semantic Worlds/);
 assert.match(html,/\/vendor\/three\/build\/three.module.js/);
 assert.doesNotMatch(html,/cdn\.jsdelivr\.net\/npm\/three/);
 for(const path of ['vendor/three/build/three.module.js','vendor/three/build/three.core.js','vendor/three/examples/jsm/loaders/GLTFLoader.js','vendor/three/LICENSE','world3d-private-companion.mjs','world3d-assets.mjs','src/world-assets/glb.mjs','veridex.mjs','src/veridex-media.mjs','community.html','veridex/index.html'])await access(join(out,path));
 assert.equal(await readFile(join(out,'index.html'),'utf8'),await readFile(new URL('../index.html',import.meta.url),'utf8'));
 const worlds=await readdir(join(out,'assets/worlds'));assert.equal(worlds.length,9);
 for(const world of worlds){
  const base=join(out,'assets/worlds',world);const manifest=await readFile(join(base,'manifest.json'));
  const original=await readFile(new URL('../assets/worlds/'+world+'/manifest.json',import.meta.url));assert.deepEqual(manifest,original);
  const glbs=(await readdir(base)).filter(n=>n.endsWith('.glb'));assert.ok(glbs.length);
  for(const name of glbs){const actual=await readFile(join(base,name)),expected=await readFile(new URL('../assets/worlds/'+world+'/'+name,import.meta.url));assert.equal(createHash('sha256').update(actual).digest('hex'),createHash('sha256').update(expected).digest('hex'));}
 }
 for(const forbidden of ['.git','node_modules','app','siren-private','desktop','docs','api'])await assert.rejects(access(join(out,forbidden)));
});
