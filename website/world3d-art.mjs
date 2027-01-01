// World-wide art direction: geographic silhouette, paths, sky, landscape and civic detail.
import {worldVisual,seededRandom,terrainHeight} from './world3d-graphics.mjs';
export const WORLD_ART=Object.freeze({
 gate:{landform:'radial escarpment',ridge:5.5,horizon:0x337877,zenith:0x070e24,layout:'radial',trees:'cypress',pave:0x597b77,rock:0x304b59},
 agora:{landform:'sunset terraced valley',ridge:4,horizon:0xe2a17f,zenith:0x222646,layout:'amphitheatre',trees:'broadleaf',pave:0xceae87,rock:0x967e68},
 forge:{landform:'volcanic rift',ridge:7.5,horizon:0x9b4d42,zenith:0x160f26,layout:'industrial',trees:'sparse',pave:0x59444a,rock:0x514047},
 market:{landform:'canal terraces',ridge:2.4,horizon:0x619aa1,zenith:0x0c2c44,layout:'avenues',trees:'broadleaf',pave:0xb6ac93,rock:0x597b74},
 archive:{landform:'cliffside observant district',ridge:8,horizon:0x796eaa,zenith:0x18132f,layout:'asymmetric',trees:'cypress',pave:0x74788d,rock:0x4b4b68},
 athenaeum:{landform:'misty stepped plateau',ridge:6.2,horizon:0x92b4c6,zenith:0x15324b,layout:'avenues',trees:'broadleaf',pave:0xc4d3d4,rock:0x5f7a92},
 observatory:{landform:'high celestial basin',ridge:9.2,horizon:0x665a9b,zenith:0x090c26,layout:'radial',trees:'cypress',pave:0x686b9b,rock:0x4f5879},
 commons:{landform:'moonlit island lagoon',ridge:4,horizon:0x4d8799,zenith:0x06172b,layout:'shoreline',trees:'palm',pave:0xddc293,rock:0x657f7f},
 workshop:{landform:'industrial river terrace',ridge:3.2,horizon:0x83a99b,zenith:0x162d36,layout:'industrial',trees:'sparse',pave:0x7e9488,rock:0x4e625e}
});
export function artTerrainHeight(id,x,z,seed=0){
 const s=WORLD_ART[id],radius=Math.hypot(x,z),front=Math.max(0,Math.min(1,(radius-31)/60));
 const base=terrainHeight(x,z,seed);
 // Keep traversable main approaches mostly level; give each world a real horizon profile.
 const a=Math.atan2(x,z),ridge=(.40+.28*Math.sin(a*3+seed)+.18*Math.cos(a*7-seed*.2))*s.ridge;
 return base+front*front*ridge;
}
function instances(T,root,geometry,material,items,name,{shadow=true}={}){
 if(items.length===0){geometry.dispose();material.dispose();return null;}
 const m=new T.InstancedMesh(geometry,material,items.length),d=new T.Object3D();
 items.forEach((o,i)=>{d.position.set(...o.p);d.scale.set(...o.s);d.rotation.set(...(o.r||[0,0,0]));d.updateMatrix();m.setMatrixAt(i,d.matrix);if(o.color!==undefined)m.setColorAt(i,new T.Color(o.color));});m.instanceMatrix.needsUpdate=true;m.castShadow=shadow;m.receiveShadow=shadow;m.name=name;root.add(m);return m;
}
export function buildArtSky(root,T,id,profile){
 const spec=WORLD_ART[id],vis=worldVisual(id);
 const sky=new T.Mesh(new T.SphereGeometry(215,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{horizon:{value:new T.Color(spec.horizon)},zenith:{value:new T.Color(spec.zenith)},sunColor:{value:new T.Color(vis.light)},sunDir:{value:new T.Vector3(-.35,.36,-.86).normalize()},time:{value:0}},vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 horizon,zenith,sunColor,sunDir;uniform float time;varying vec3 vDir;void main(){vec3 d=normalize(vDir);float h=pow(clamp(d.y*.88+.10,0.,1.),.58);float band=exp(-abs(d.y-.07)*6.);float light=pow(max(0.,dot(d,sunDir)),18.);float cloud=sin(d.x*12.+sin(d.z*10.+time*.012)*1.8)+.5*sin(d.x*31.+d.z*13.);float mist=smoothstep(.45,1.25,cloud)*exp(-abs(d.y-.18)*11.);vec3 c=mix(horizon*.62,zenith,h);c+=horizon*band*.22+sunColor*(light*.19+mist*.055);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 sky.name='art-directed-gradient-sky';sky.renderOrder=-10;sky.frustumCulled=false;root.add(sky);
 return {sky,update:t=>sky.material.uniforms.time.value=t};
}
export function buildArtLandscape(root,T,id,profile){
 const art=WORLD_ART[id],vis=worldVisual(id),rng=seededRandom(id+'-art-v2'),group=new T.Group();group.name='crafted-landscape-'+id;root.add(group);
 const standard=(color,params={})=>new T.MeshStandardMaterial({color,roughness:.78,metalness:.10,...params});
 const pavers=[],trim=[],lights=[],posts=[],rocks=[],background=[],boulders=[],shrubs=[];
 const seed=Object.keys(WORLD_ART).indexOf(id)*7,ground=(x,z)=>id==='commons'?-.2:artTerrainHeight(id,x,z,seed);
 if(id!=='commons'){
  const lanes=art.layout==='radial'?8:art.layout==='industrial'?4:3;
  for(let lane=0;lane<lanes;lane++){
   const a=art.layout==='radial'?lane*Math.PI/4:art.layout==='industrial'?[0,Math.PI/2,Math.PI,Math.PI*1.5][lane]:[0,Math.PI*.58,-Math.PI*.58][lane];
   for(let j=0;j<17;j++){const d=13+j*2.7,x=Math.sin(a)*d,z=Math.cos(a)*d;if(z<-16&&z>-29&&Math.abs(x)<22)continue;
    pavers.push({p:[x,ground(x,z)+.13,z],s:[2.6,.16,2.62],r:[0,a,0],color:seededColor(T,art.pave,rng,.09)});
    for(const side of [-1,1]){const px=x+side*Math.cos(a)*1.5,pz=z-side*Math.sin(a)*1.5;trim.push({p:[px,ground(px,pz)+.23,pz],s:[.09,.06,2.46],r:[0,a,0]});if(j%6===1){posts.push({p:[px,ground(px,pz)+1.13,pz],s:[.12,2.0,.12]});lights.push({p:[px,ground(px,pz)+2.24,pz],s:[.22,.25,.22]});}}
   }
  }
  for(let i=0;i<38;i++){const a=i*2.399,r=31+rng()*35,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<12&&Math.abs(z)<38)continue;const g=ground(x,z),scale=.35+rng()*1.4;rocks.push({p:[x,g+.30,z],s:[scale*1.5,scale*.7,scale],r:[rng(),rng()*6.2,rng()],color:seededColor(T,art.rock,rng,.23)});}
 }else{
  for(let i=0;i<26;i++){const a=i*Math.PI*2/26,x=Math.sin(a)*9.8,z=9+Math.cos(a)*9.8;trim.push({p:[x,.09,z],s:[.16,.09,1.95],r:[0,a,0]});}
 }
 // Sculpted horizon: layered crags with varied heights and widths, not repeated box buildings.
 for(let i=0;i<(profile.id==='lightweight'?15:28);i++){const a=i*Math.PI*2/(profile.id==='lightweight'?15:28)+rng()*.18,r=95+rng()*22,x=Math.sin(a)*r,z=Math.cos(a)*r,scale=8+rng()*11;const h=art.ridge*(1.7+rng()*2.2);background.push({p:[x,-1+h*.30,z],s:[scale,h,scale*.9],r:[rng()*.18,a,rng()*.12],color:seededColor(T,art.rock,rng,.22)});}
 if(id==='forge')for(let i=0;i<24;i++){const a=i*2.399,r=36+rng()*22,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<14&&Math.abs(z)<30)continue;boulders.push({p:[x,ground(x,z)+.9,z],s:[.55,1.2+rng()*2,.67],r:[.1,a,.3],color:undefined});}
 if(id!=='commons'&&art.trees!=='sparse')for(let i=0;i<48;i++){const a=i*2.399,r=16+rng()*34,x=Math.sin(a)*r,z=Math.cos(a)*r;if(Math.abs(x)<6&&Math.abs(z)<32)continue;shrubs.push({p:[x,ground(x,z)+.35,z],s:[.58,.5,.7],r:[0,a,0],color:seededColor(T,vis.leaf,rng,.22)});}
 instances(T,group,new T.BoxGeometry(1,1,1),standard(0xffffff),pavers,'civic-paved-routes');
 instances(T,group,new T.BoxGeometry(1,1,1),standard(vis.accent,{emissive:vis.accent,emissiveIntensity:.55}),trim,'luminous-route-inlay',{shadow:false});
 instances(T,group,new T.CylinderGeometry(1,1,1,8),standard(0x354651,{metalness:.24}),posts,'street-lantern-columns');
 instances(T,group,new T.SphereGeometry(1,9,7),standard(vis.light,{emissive:vis.accent,emissiveIntensity:1.35}),lights,'street-lantern-diffusers',{shadow:false});
 instances(T,group,new T.DodecahedronGeometry(1,0),standard(0xffffff),rocks,'terrain-stones');
 instances(T,group,new T.IcosahedronGeometry(1,1),standard(0xffffff),background,'layered-mountain-silhouette',{shadow:false});
 instances(T,group,new T.OctahedronGeometry(1),standard(0xad654d,{emissive:0x6c2009,emissiveIntensity:.25}),boulders,'forge-mineral-outcrops');
 instances(T,group,new T.IcosahedronGeometry(1,1),standard(0xffffff),shrubs,'varied-ground-foliage');
 return group;
}
function seededColor(T,color,rng,variation){return new T.Color(color).multiplyScalar(1-variation/2+rng()*variation).getHex();}
