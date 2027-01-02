import {cp,copyFile,mkdir,readFile,writeFile,rm,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const engine=resolve(repo,'node_modules/three');
// Explicit public-only output: community world mirror, existing Veridex routes,
// and the pinned browser engine. Never copy the checkout, app data or any
// privately selected companion asset into the served directory.
export async function assembleVercelPreview(destination){
 const out=resolve(destination);
 await mkdir(out,{recursive:true});
 await cp(resolve(repo,'website'),out,{recursive:true});
 await copyFile(resolve(repo,'website/index.html'),resolve(out,'community.html'));
 for(const name of ['index.html','veridex.css','veridex.mjs'])await copyFile(resolve(repo,name),resolve(out,name));
 await cp(resolve(repo,'veridex'),resolve(out,'veridex'),{recursive:true});
 await copyFile(resolve(repo,'src/veridex-media.mjs'),resolve(out,'src/veridex-media.mjs'));
 const vendor=resolve(out,'vendor/three');
 await mkdir(resolve(vendor,'build'),{recursive:true});
 const {version}=JSON.parse(await readFile(resolve(engine,'package.json'),'utf8'));
 if(version!==JSON.parse(await readFile(resolve(repo,'package.json'),'utf8')).dependencies.three)throw Error('Three dependency must match the exact pinned browser version');
 for(const name of ['three.module.js','three.core.js'])await copyFile(resolve(engine,'build',name),resolve(vendor,'build',name));
 await cp(resolve(engine,'examples/jsm'),resolve(vendor,'examples/jsm'),{recursive:true});
 await copyFile(resolve(engine,'LICENSE'),resolve(vendor,'LICENSE'));
 const html=await readFile(resolve(out,'world3d.html'),'utf8');
 const local=html.replace('https://cdn.jsdelivr.net/npm/three@'+version+'/build/three.module.js','/vendor/three/build/three.module.js').replace('https://cdn.jsdelivr.net/npm/three@'+version+'/examples/jsm/','/vendor/three/examples/jsm/');
 if(local===html||local.includes('cdn.jsdelivr.net/npm/three'))throw Error('World import map could not be bound to the pinned local engine');
 await writeFile(resolve(out,'world3d.html'),local);
 await writeFile(resolve(out,'.navel-preview-build'),'generated static preview\n');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=resolve(repo,'dist-preview');
 let exists=true;try{await access(out);}catch(e){if(e.code!=='ENOENT')throw e;exists=false;}
 if(exists){if(await readFile(resolve(out,'.navel-preview-build'),'utf8').catch(()=>null)!=='generated static preview\n')throw Error('Refusing to replace an unrecognized output directory');await rm(out,{recursive:true});}
 await mkdir(out,{recursive:true});await writeFile(resolve(out,'.navel-preview-build'),'generated static preview\n');
 await assembleVercelPreview(out);
 console.log('Created public static preview with all nine world assets and the pinned Three.js engine.');
}
