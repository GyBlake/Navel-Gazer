// Original, geometry-authored landmark kit. All output is self-contained glTF 2.0.
// Apache-2.0 (repository license). Rebuild: node scripts/compile-nexus-landmarks.mjs
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORLD_VISUALS } from '../app/world3d-graphics.mjs';
import { inspectGlb } from '../src/world-assets/glb.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
// GLTFExporter uses the browser FileReader interface; provide exactly the binary
// operations needed in Node. No canvas, network or external source assets.
globalThis.FileReader??=class {readAsArrayBuffer(blob){blob.arrayBuffer().then(b=>{this.result=b;this.onloadend?.();},e=>this.onerror?.(e));}};
const palette={
 gate:[0x182c37,0x819da6,0xd7bb7a,0x9affdf,0x30495b],
 agora:[0x6c5247,0xe7cda2,0xbe8e58,0xffddac,0x275d6a],
 forge:[0x252329,0x514747,0xb17e4b,0xff9a40,0x613230],
 market:[0x294851,0xb4c8c2,0xd2aa72,0x7bf6e5,0x244864],
 archive:[0x22283e,0x74809a,0x9c91c5,0xc6b2ff,0x3a4768],
 athenaeum:[0x49687e,0xd8e6e2,0xc7b785,0xa6f0ff,0x335c84],
 observatory:[0x252d4b,0x748aa9,0xb5a6d2,0xc4baff,0x29365c],
 commons:[0x4a5550,0xe5d6ac,0xd9ad64,0x9ceefe,0x244d61],
 workshop:[0x283b40,0x829c9b,0xc2a265,0xffd48c,0x314f54]
};
export function buildLandmarkModel(id){
 if(!Object.hasOwn(palette,id))throw Error('unknown landmark '+id);
 const [base,stone,metal,glow,glass]=palette[id],scene=new T.Scene();scene.name='nexus-landmark-'+id;
 const mats={
  base:new T.MeshStandardMaterial({name:'deep cladding',color:base,roughness:.72,metalness:.17}),
  stone:new T.MeshStandardMaterial({name:'cut stone',color:stone,roughness:.66,metalness:.06}),
  metal:new T.MeshStandardMaterial({name:'brushed alloy',color:metal,roughness:.29,metalness:.67}),
  glow:new T.MeshStandardMaterial({name:'luminous seams',color:glow,roughness:.3,emissive:glow,emissiveIntensity:1.1,metalness:.12}),
  glass:new T.MeshStandardMaterial({name:'tinted ceramic',color:glass,roughness:.22,metalness:.41})
 };
 const geos={box:new T.BoxGeometry(1,1,1),cylinder:new T.CylinderGeometry(1,1,1,16),pillar:new T.CylinderGeometry(.83,1,1,12),cone:new T.ConeGeometry(1,1,16),sphere:new T.SphereGeometry(1,18,12),hemisphere:new T.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),ring:new T.TorusGeometry(1,.038,6,48),heavyRing:new T.TorusGeometry(1,.095,8,48),arch:new T.TorusGeometry(1,.075,8,40,Math.PI),crystal:new T.OctahedronGeometry(1,0),wedge:new T.CylinderGeometry(1,1,1,3),tile:new T.CylinderGeometry(1,1,1,6)};
 const groups=new Map(),obj=new T.Object3D();let polygonCount=0;
 const add=(g,m,p,s=[1,1,1],r=[0,0,0])=>{const key=g+'_'+m;const list=groups.get(key)||[];list.push({p,s,r});groups.set(key,list);};
 const box=(m,x,y,z,w,h,d,ry=0)=>add('box',m,[x,y,z],[w,h,d],[0,ry,0]);
 const cyl=(m,x,y,z,r,h)=>add('cylinder',m,[x,y,z],[r,h,r]);
 const prism=(m,x,y,z,r,h)=>add('tile',m,[x,y,z],[r,h,r]);
 const ring=(m,x,y,z,r,axis='y',tube='ring')=>add(tube,m,[x,y,z],[r,r,r],axis==='y'?[Math.PI/2,0,0]:axis==='x'?[0,Math.PI/2,0]:[0,0,0]);
 const radial=(n,r,fn,z=0)=>{for(let i=0;i<n;i++){const a=i*Math.PI*2/n;fn(Math.sin(a)*r,Math.cos(a)*r+z,a,i);}};
 const step=(r,y,h=.3)=>{cyl('base',0,y,0,r,h);cyl('stone',0,y+h*.55,0,r*.98,h*.2);ring('metal',0,y+h*.68,0,r*.94);};
 const col=(x,z,h,r=.22,baseY=0)=>{cyl('base',x,baseY+.16,z,r*1.65,.32);cyl('metal',x,baseY+.42,z,r*1.32,.16);add('pillar','stone',[x,baseY+h/2+.45,z],[r,h,r]);cyl('metal',x,baseY+h+.42,z,r*1.45,.24);cyl('stone',x,baseY+h+.62,z,r*1.67,.22);};
 const lamp=(x,z,y=0)=>{cyl('base',x,y+.25,z,.25,.5);cyl('metal',x,y+1.2,z,.10,1.4);add('sphere','glow',[x,y+2.05,z],[.23,.26,.23]);add('cone','metal',[x,y+2.42,z],[.38,.35,.38]);};
 const arch=(x,y,z,r,mat='stone',rz=0)=>add('arch',mat,[x,y,z],[r,r,r],[0,0,rz]);
 const edge=(x,y,z,w,d)=>{box('metal',x,y,z,w,.11,d);box('base',x,y+.1,z,w*.97,.09,d*.94);};
 const tileRing=(r,n,y)=>radial(n,r,(x,z,a)=>box('stone',x,y,z,.7,.08,1.4,a));

 switch(id){
 case 'gate':{
  // Gate core: double toroidal vault + eight directional obelisk fixtures.
  step(11.4,.08,.34);step(9.2,.31,.30);tileRing(10.2,32,.28);ring('glow',0,.52,0,8.4);ring('metal',0,.52,0,5.8);
  for(const x of [-5.8,5.8]){col(x,-9,8,.55,.18);box('base',x,4.7,-9,1.65,7.8,1.25);box('glow',x,4.8,-8.29,.10,6.2,.06);add('crystal','glow',[x,9.7,-9],[.55,1.1,.55]);}
  ring('base',0,6.1,-9,5.45,'z','heavyRing');ring('metal',0,6.1,-8.91,5.12,'z');ring('glow',0,6.1,-8.78,4.83,'z');
  for(let i=0;i<24;i++){const a=i*Math.PI/12;box(i%3===0?'glow':'metal',Math.sin(a)*5.4,6.1+Math.cos(a)*5.4,-8.65,.16,.5,.18,-a);}
  radial(8,9.5,(x,z,a)=>{prism('base',x,.45,z,.57,.9);add('crystal','metal',[x,1.8,z],[.56,1.0,.56]);add('crystal','glow',[x,2.65,z],[.25,.5,.25]);});
  break;
 }
 case 'agora':{
  // Open-air civic theatre: tiered seating, encircling colonnade, bronze speaker canopy.
  for(let n=0;n<3;n++){const r=7.9+n*1.18;for(let i=0;i<23;i++){const a=Math.PI*.14+i*Math.PI*1.72/22;const x=Math.sin(a)*r,z=-Math.cos(a)*r;box(n===2?'stone':'base',x,.5+n*.38,z,2.15,.43,1.05,a);box('metal',x,.75+n*.38,z,2.08,.10,.9,a);}}
  step(5.6,.14,.36);step(3.4,.43,.25);ring('glow',0,.62,0,3.15);
  for(let i=0;i<13;i++){const a=-Math.PI*.75+i*Math.PI*1.5/12,x=Math.sin(a)*11.4,z=-Math.cos(a)*11.4;col(x,z,5.9,.27);if(i%2===0)lamp(x*.91,z*.91);}
  add('heavyRing','metal',[0,6.9,0],[11.4,11.4,11.4],[Math.PI/2,0,0]);ring('glow',0,7.2,0,11.35);
  col(0,0,2.0,.48,.8);add('crystal','glow',[0,4.5,0],[.74,1.55,.74]);ring('metal',0,4.6,0,2.15,'z');ring('metal',0,4.6,0,2.15,'x');
  break;
 }
 case 'forge':{
  // Energy forge: radiator fins, split arc furnace, conduit manifolds, cooling stacks.
  step(9.9,.15,.35);step(7.8,.41,.5);cyl('base',0,1.7,0,3.6,2.2);cyl('metal',0,2.65,0,3.95,.44);cyl('glass',0,3.0,0,3.35,.55);
  ring('glow',0,3.4,0,3.28);add('crystal','glow',[0,5.3,0],[1.2,2.4,1.2]);ring('metal',0,5.4,0,3.25,'z','heavyRing');ring('glow',0,5.4,0,2.87,'x');
  radial(8,6.9,(x,z,a,i)=>{box('base',x,2.6,z,1.45,5.2,1.2,a);box('metal',x,5.5,z,1.8,.55,1.6,a);box('glow',x,2.9,z,1.05,.09,1.3,a);for(let j=0;j<4;j++)box('metal',x,1.1+j*.8,z,1.62,.13,1.52,a);if(i%2===0)add('arch','metal',[x,5.4,z],[2.0,2.2,2.0],[0,a,0]);});
  for(const x of [-8.2,8.2])for(const z of [-7.5,-4.8]){cyl('base',x,3.7,z,.75,7.4);cyl('metal',x,7.4,z,1.0,.65);cyl('glow',x,7.8,z,.7,.16);}
  for(const z of [-3.6,3.6]){box('metal',0,.7,z,12,.28,.25);box('glow',0,.85,z,11,.1,.08);}
  break;
 }
 case 'market':{
  // Trade hall: colonnaded side arcades, actual balanced-scale centerpiece, counters and lanterns.
  step(9.7,.12,.32);step(6,.38,.24);
  for(const side of [-1,1]){const x=side*7.5;for(let i=0;i<4;i++){const z=-5.8+i*3.8;col(x,z,4.4,.22);col(x+side*3.0,z,4.4,.22);box('base',x+side*1.5,1,z,2.35,1.6,2.2);box('metal',x+side*1.5,1.9,z,2.55,.18,2.5);for(let j=0;j<3;j++)add('crystal','glow',[x+side*(.8+j*.65),2.25,z],[.18,.27,.18]);lamp(x,z+1.5);}
   box('stone',x+side*1.5,5.25,0,3.6,.28,15.3);box('glass',x+side*1.5,5.5,0,3.35,.23,15);box('metal',x-side*.15,5.7,0,.24,.28,15.2);}
  col(0,0,5.7,.62,.6);cyl('base',0,1.2,0,1.9,1.1);box('metal',0,6.65,0,11.7,.34,.52);ring('glow',0,7.6,0,1.2,'z');
  for(const x of [-4.5,4.5]){for(const dx of [-.55,.55])box('metal',x+dx,4.98,0,.065,3.1,.065);cyl('metal',x,3.35,0,1.7,.14);cyl('glass',x,3.47,0,1.52,.12);ring('glow',x,3.58,0,1.4);}
  break;
 }
 case 'archive':{
  // Terraced archive with memory ribs, vertical glass stacks and light prism.
  for(let k=0;k<4;k++){const w=13.8-k*2.4;box('base',0,.65+k*1.85,-.8,w,1.3,8.5-k*.65);box('stone',0,1.37+k*1.85,-.8,w+.23,.22,8.7-k*.65);}
  for(const side of [-1,1]){for(let k=0;k<4;k++){const x=side*(4.2+k*1.7),z=-4.5+k*.8,h=8.8-k*.8;box('glass',x,h/2,z,1.28,h,2.8);box('metal',x,h+.13,z,1.5,.23,3.0);for(let j=0;j<8;j++){box('glow',x,.7+j*h/9,z+1.42,1.0,.08,.06);}}}
  box('base',0,5.5,-3.9,2.7,10.5,2.3);for(let i=0;i<5;i++)box('metal',-.95+i*.47,5.5,-2.65,.08,10,.1);
  add('crystal','glow',[0,11.5,-3.9],[1.25,2.35,1.25]);ring('metal',0,11.8,-3.9,2.7,'z');ring('glow',0,11.8,-3.8,2.45,'x');
  for(const x of [-4.5,4.5]){box('stone',x,.7,6.4,2.4,1.25,2);for(let j=0;j<4;j++)box('glow',x,.5+j*.25,7.42,1.8,.07,.04);}
  break;
 }
 case 'athenaeum':{
  // Domed open library with circular peristyle, bookshelves, scholar's dais.
  step(10.2,.15,.35);step(8.4,.43,.33);step(5.5,.75,.23);
  radial(12,7.85,(x,z,a)=>{col(x,z,6.25,.32,.7);if(Math.cos(a)<.55){box('glass',x*.82,2.45,z*.82,1.8,3.4,.57,a);for(let j=0;j<6;j++)box('metal',x*.82,1.05+j*.55,z*.82,1.78,.07,.62,a);}});
  ring('stone',0,7.65,0,8.02,'y','heavyRing');ring('metal',0,7.85,0,7.84);add('hemisphere','glass',[0,7.65,0],[7.45,4.25,7.45]);ring('glow',0,7.82,0,7.55);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;add('arch','metal',[0,7.65,0],[7.48,4.34,7.48],[0,a,0]);}
  add('crystal','glow',[0,12.15,0],[.4,1.0,.4]);col(0,0,1.7,.65,1.0);add('crystal','glow',[0,3.8,0],[.65,1.05,.65]);ring('metal',0,4,0,1.8,'z');
  for(const x of [-10.5,10.5])lamp(x,5.2);
  break;
 }
 case 'observatory':{
  // Armillary observatory with telescope mount, rotating-ring form and satellite towers.
  step(10.4,.14,.35);step(7.3,.4,.4);cyl('base',0,2.1,0,2.5,3.4);cyl('metal',0,4.1,0,2.0,.5);add('sphere','glass',[0,7.4,0],[2.35,2.35,2.35]);ring('glow',0,7.4,0,2.6,'y');
  for(const [rx,ry,rz,r] of [[.35,0,.5,4.6],[1.12,.72,0,4.1],[0,.45,1,3.6]]){add('heavyRing','metal',[0,7.4,0],[r,r,r],[rx,ry,rz]);add('ring','glow',[0,7.4,0],[r*.97,r*.97,r*.97],[rx,ry,rz]);}
  for(const x of [-8.4,8.4]){cyl('base',x,2.8,-3.8,1.65,5.6);cyl('metal',x,5.8,-3.8,1.84,.35);add('hemisphere','glass',[x,5.9,-3.8],[1.6,1.6,1.6]);ring('glow',x,6.0,-3.8,1.6);}
  for(let i=0;i<12;i++){const a=i*Math.PI/6;add('crystal',i%3===0?'glow':'metal',[Math.sin(a)*6.4,1.2,Math.cos(a)*6.4],[.18,.62,.18]);}
  break;
 }
 case 'workshop':{
  // Integration hangar: assembly gantry, suspended fabrication arm, workbenches.
  step(10.5,.10,.34);box('base',0,.35,-.9,13.9,.35,11.4);edge(0,.67,-.9,13.6,11.1);
  for(const x of [-6.8,6.8])for(const z of [-5.5,4.8]){box('base',x,3.5,z,.85,7,.85);box('metal',x,6.95,z,1.2,.35,1.2);box('glow',x,3.7,z,.1,5.5,.88);}
  for(const z of [-5.5,4.8]){box('metal',0,7.15,z,14.8,.55,.61);for(let i=0;i<8;i++)box('base',-6+i*1.7,7.55,z,1.4,.2,.32);}
  for(const x of [-6.8,6.8])box('metal',x,7.15,-.35,.6,.6,10.9);
  box('base',0,7.1,-.35,13,.48,1.2);box('glow',0,6.8,-.35,12,.12,.7);box('metal',0,6.3,-.35,1.7,.75,1.7);cyl('metal',0,5.1,-.35,.27,1.9);add('crystal','glow',[0,3.9,-.35],[.55,.82,.55]);
  for(const x of [-4.5,4.5]){box('base',x,1.1,0,3.7,1.7,2.25);box('metal',x,2.0,0,4.0,.2,2.5);for(let j=0;j<3;j++)box('glow',x-1.15+j*1.15,2.17,0,.5,.1,1.7);}
  break;
 }
 case 'commons':{
  // Harbor promenade asset, deliberately separate from the existing palace and dolphin.
  const z=7.0;
  for(const side of [-1,1]){for(let i=0;i<6;i++){const x=side*(4.8+i*.82),pz=z-2.3-i*.82;prism('stone',x,.02,pz,.48,.45);cyl('metal',x,.65,pz,.13,.92);add('sphere','glow',[x,1.23,pz],[.14,.17,.14]);if(i<5)box('metal',x+side*.42,.75,pz-.41,1.14,.09,.09,side*.78);}
   for(const pz of [1.2,-6.0]){col(side*8.8,pz,3.65,.24);add('hemisphere','metal',[side*8.8,4.55,pz],[.58,.56,.58]);lamp(side*10,pz+.35);}
   for(let i=0;i<4;i++)box('stone',side*(3.2+i*1.1),.04,-2.4,1.03,.23,1.6);
  }
  for(let i=0;i<10;i++){const a=i*Math.PI/9;const x=Math.sin(a)*4.5,pz=7.6+Math.cos(a)*4.5;box('metal',x,.07,pz,.62,.08,.16,a);}
  break;
 }
 }
 // A stable GLB batch per primitive/material, not one draw call per ornament.
 for(const [key,items] of [...groups.entries()].sort(([a],[b])=>a.localeCompare(b))){
  const [g,m]=key.split('_'),geo=geos[g],mesh=new T.InstancedMesh(geo,mats[m],items.length);mesh.name=key;items.forEach(({p,s,r},i)=>{obj.position.set(...p);obj.scale.set(...s);obj.rotation.set(...r);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);});mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);polygonCount+=(geo.index?.count??geo.attributes.position.count)/3*items.length;
 }
 return {scene,triangles:polygonCount};
}
async function compile(){
 const check=process.argv.includes('--check');
 const reports=[];
 for(const id of Object.keys(WORLD_VISUALS)){
  const {scene,triangles}=buildLandmarkModel(id),worldId=id==='commons'?'shamayim-harbor':id;
  const dir=resolve(ROOT,'assets/worlds',worldId),asset='signature-landmark.glb',path=resolve(dir,asset);
  const buffer=Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true,includeCustomExtensions:false}));inspectGlb(buffer);
  const sha256=createHash('sha256').update(buffer).digest('hex');
  const manifest={schema:'nexus.world-assets.v1',worldId,revision:2,units:'meters',coordinateSystem:'right-handed-y-up',budgets:{maxTriangles:60000,maxTextureDimension:1024,maxAssets:8},assets:[{id:id+'-signature-landmark',kind:'environment',format:'glb',uri:'/assets/worlds/'+worldId+'/'+asset,license:{spdx:'Apache-2.0',source:'scripts/compile-nexus-landmarks.mjs',author:'Navel-Gazer contributors',attribution:'Original Nexus landmark geometry, repository Apache-2.0 license'},provenance:{origin:'Authored procedural hard-surface geometry; no external assets',createdAt:'2027-01-01T00:00:00.000Z',sha256},transform:{position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]},quality:{triangles,maxTextureDimension:0}}],scene:{assembly:'verified-asset-with-procedural-fallback',visualCanon:WORLD_VISUALS[id].architecture}};
  const json=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
  const packageDir=resolve(ROOT,'worlds',worldId),packagePath=resolve(packageDir,'world.manifest.json'),position={x:0,y:0,z:0},rotation={x:0,y:0,z:0},scale={x:1,y:1,z:1},transform={position,rotation,scale};
  const authored=manifest.assets[0],assetRecord={id:authored.id,format:'glb',uri:authored.uri,sha256,license:authored.license,provenance:{source:authored.provenance.origin,creator:authored.license.author,createdAt:authored.provenance.createdAt},triangleCount:triangles};
  const placement={id:id+'-signature-landmark',kind:'architecture',assetId:assetRecord.id,transform,quality:{triangleBudget:triangles},proceduralFallback:{factory:id==='commons'?'harbor-promenade':'domain-landmark',parameters:{domainId:id,architecture:WORLD_VISUALS[id].architecture}}};
  let packageManifest;
  if(id==='commons'){
   packageManifest=JSON.parse(await readFile(packagePath,'utf8'));packageManifest.world.revision=4;packageManifest.assets=[assetRecord];packageManifest.placements=packageManifest.placements.filter(p=>p.id!==placement.id);packageManifest.placements.push(placement);
  }else{
   const placements=[['terrain','ridged-terrain'],['city','procedural-city'],['foliage','instanced-foliage'],['water','wave-basin'],['sky','art-directed-sky'],['companion','procedural-companion']].map(([kind,factory])=>({id:id+'-'+kind,kind,procedural:{factory,parameters:{domainId:id,architecture:WORLD_VISUALS[id].architecture}},transform}));
   packageManifest={schema:'nexus.world-manifest.v1',world:{id:'nexus-world:'+id,name:WORLD_VISUALS[id].name,domainId:id,revision:2,units:'meters',coordinateSystem:'right-handed-y-up',spawn:{x:0,y:0,z:13}},assets:[assetRecord],placements:[...placements,placement],qualityBudgets:{maxDrawCalls:450,maxTriangles:220000,maxTextureBytes:134217728,maxFrameTimeMs:41.67},provenance:{source:'Navel-Gazer original environment and landmark package',createdAt:'2027-01-01T00:00:00.000Z',visualCanon:WORLD_VISUALS[id].architecture}};
  }
  const packageJson=Buffer.from(JSON.stringify(packageManifest,null,2)+'\n');
  if(check){for(const [p,b] of [[path,buffer],[resolve(dir,'manifest.json'),json],[packagePath,packageJson]])if(!(await readFile(p)).equals(b))throw Error('Nonreproducible asset: '+p);}
  else{await mkdir(dir,{recursive:true});await writeFile(path,buffer);await writeFile(resolve(dir,'manifest.json'),json);await mkdir(packageDir,{recursive:true});await writeFile(packagePath,packageJson);}
  reports.push({id,triangles,bytes:buffer.length,sha256});
 }
 console.log(JSON.stringify(reports,null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await compile();
