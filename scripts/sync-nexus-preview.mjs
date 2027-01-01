import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const files=['world.html','world.css','world.mjs','world-runtime.mjs','world3d.html','world3d.css','world3d.mjs','world3d-runtime.mjs','world3d-shamayim.mjs','world3d-expansion.mjs','world3d-domains.mjs','world3d-assets.mjs','world3d-rings.mjs','world3d-graphics.mjs','world3d-environment.mjs','world3d-companions.mjs'].map(name=>['app/'+name,'website/'+name]);
files.push(['src/world-assets.mjs','website/src/world-assets.mjs'],['src/world-assets/glb.mjs','website/src/world-assets/glb.mjs'],['assets/worlds/shamayim-harbor/manifest.json','website/assets/worlds/shamayim-harbor/manifest.json']);
for(const [source,target] of files){
 let content=await readFile(resolve(root,source),'utf8');
 if(source==='app/world3d.html')content=content.replace('/vendor/three/build/three.module.js','https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js').replace('/vendor/three/examples/jsm/','https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/').replace('Nexus 3D | Navel Gazer','Nexus | Nine Semantic Worlds');
 const dest=resolve(root,target);
 if(process.argv.includes('--check')){if(await readFile(dest,'utf8').catch(()=>null)!==content)throw new Error('Preview drift: '+target);}
 else {await mkdir(dirname(dest),{recursive:true});await writeFile(dest,content);}
}
