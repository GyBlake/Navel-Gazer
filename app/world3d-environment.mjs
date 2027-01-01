import {WORLD_ART,artTerrainHeight} from './world3d-art.mjs';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {WORLD_VISUALS,worldVisual,seededRandom,terrainHeight,QUALITY_PROFILES} from './world3d-graphics.mjs';

function textureSet(T,size,seed){
 const rng=seededRandom(seed),albedo=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4),bump=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,grain=(rng()-.5)*26,vein=Math.sin(x*.23+Math.sin(y*.15)*2)*9,brick=(x%16===0||y%16===0)?-15:0,v=Math.round(Math.max(0,Math.min(255,211+grain+vein+brick)));
  for(let k=0;k<3;k++){albedo[i+k]=v;rough[i+k]=Math.round(155+rng()*60);bump[i+k]=Math.round(128+grain+vein+brick);}albedo[i+3]=rough[i+3]=bump[i+3]=255;}
 const tex=(bytes,srgb=false)=>{const t=new T.DataTexture(bytes,size,size);t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if(srgb)t.colorSpace=T.SRGBColorSpace;return t;};
 return {map:tex(albedo,true),roughnessMap:tex(rough),bumpMap:tex(bump),bumpScale:.12};
}
export function createWorldMaterials(T,id,profile=QUALITY_PROFILES.lightweight){
 const s=worldVisual(id),maps=textureSet(T,profile.textureSize,id);
 const mk=(color,extra={})=>profile.physical?new T.MeshPhysicalMaterial({color,roughness:.65,metalness:.16,clearcoat:.2,clearcoatRoughness:.35,...extra}):new T.MeshStandardMaterial({color,roughness:.68,metalness:.12,...extra});
 return {ground:mk(s.ground,{...maps,roughness:.93,metalness:.02}),stone:mk(s.stone,{...maps,roughness:.68}),roof:mk(s.roof,{roughness:.4,metalness:.28}),leaf:mk(s.leaf,{roughness:.88}),trunk:mk(0x5d473a,{roughness:.85}),accent:mk(s.accent,{emissive:s.accent,emissiveIntensity:.45,roughness:.25,metalness:.4}),glass:mk(s.accent,{emissive:s.accent,emissiveIntensity:.8,roughness:.18,metalness:.22}),water:mk(s.water,{roughness:.2,metalness:.32})};
}
function instances(T,root,geometry,material,transforms,name){
 if(!transforms.length){geometry.dispose();return null;}
 const mesh=new T.InstancedMesh(geometry,material,transforms.length),dummy=new T.Object3D();
 transforms.forEach((t,i)=>{dummy.position.set(...t.p);dummy.rotation.set(...(t.r||[0,0,0]));dummy.scale.set(...(t.s||[1,1,1]));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;
}
function terrain(T,root,id,profile,mat){
 const g=new T.PlaneGeometry(180,180,profile.subdivisions,profile.subdivisions);g.rotateX(-Math.PI/2);const p=g.attributes.position,seed=Object.keys(WORLD_VISUALS).indexOf(id)*7;
 for(let i=0;i<p.count;i++)p.setY(i,artTerrainHeight(id,p.getX(i),p.getZ(i),seed));g.computeVertexNormals();
 const floor=new T.Mesh(g,mat.ground);floor.name='ridged-terrain';floor.receiveShadow=true;root.add(floor);
 const plaza=new T.Mesh(new T.CylinderGeometry(13.5,14,.65,64),mat.stone);plaza.position.y=-.25;plaza.name='civic-plaza';plaza.receiveShadow=true;root.add(plaza);
 const rings=[];for(let i=0;i<4;i++)rings.push({p:[0,.105+i*.007,0],r:[Math.PI/2,0,0],s:[1+i*.45,1+i*.45,1]});
 instances(T,root,new T.TorusGeometry(5.6,.045,6,80),mat.accent,rings,'semantic-wayfinding');
 return seed;
}
function city(T,root,s,profile,mat,rng,id){
 const bodies=[],roofs=[],windows=[],pillars=[],bands=[],recess=[],balconies=[],details=[],domes=[];
 for(let i=0;i<profile.city;i++){
  const side=i%2===0?-1:1,along=Math.floor(i/2),row=along%3;
  const x=s.radial?Math.sin(i*2.399)*(30+rng()*30):side*(18+(along%9)*5+rng()*4);
  const z=s.radial?Math.cos(i*2.399)*(30+rng()*30):-22-row*15-rng()*10;
  const h=3+s.height*(.35+rng()*.88),w=3+rng()*4,d=3.3+rng()*4,ground=artTerrainHeight(id,x,z,Object.keys(WORLD_ART).indexOf(id)*7),y=h/2+ground;
  bodies.push({p:[x,y,z],s:[w,h,d]});
  const shape=s.architecture;
  // Rhythmic roof silhouettes differentiate domains and leave central routes clear.
  if(['temple','terrace','arcade','harbor'].includes(shape))roofs.push({p:[x,h+.55+ground,z],s:[w*1.23,1.1,d*1.23],r:[0,Math.PI/4,0]});
  else if(['monolith','spire'].includes(shape))roofs.push({p:[x,h+1.4+ground,z],s:[w*.65,2.8,d*.65],r:[0,i*.17,0]});
  else {bands.push({p:[x,h+.17+ground,z],s:[w*1.14,.34,d*1.14]});if(shape==='industrial'||shape==='hangar')pillars.push({p:[x+w*.24,h+1+ground,z],s:[.55,2.2,.55]});}
  for(let level=1;level<Math.min(6,h/2);level++){
   const wy=level*1.85+ground;for(let j=-1;j<=1;j++){recess.push({p:[x+j*w*.26,wy,z+d/2+.021],s:[.58,1.1,.12]});windows.push({p:[x+j*w*.26,wy,z+d/2+.10],s:[.37,.76,1]});}
   for(const side of [-1,1]){recess.push({p:[x+side*(w/2+.02),wy,z],s:[.09,1.13,1.2]});windows.push({p:[x+side*(w/2+.08),wy,z],s:[.8,.71,1],r:[0,side*Math.PI/2,0]});}
   if((level+i)%3===0&&['temple','terrace','arcade'].includes(shape))balconies.push({p:[x,wy-.55,z+d/2+.36],s:[w*.80,.18,.88]});
   if(shape==='stack'||shape==='industrial')bands.push({p:[x,wy+.55,z],s:[w*1.04,.09,d*1.04]});
  }
  if(['temple','terrace'].includes(shape)&&i%4===0)domes.push({p:[x,h+.95+ground,z],s:[w*.45,1.4,d*.41]});
  for(const dx of [-w*.47,w*.47])details.push({p:[x+dx,y,z+d*.503],s:[.13,h*.95,.19]});
  bands.push({p:[x,h*.08+ground,z],s:[w*1.08,.18,d*1.08]});
  if(shape==='temple'||shape==='arcade')for(const dx of [-w*.36,w*.36])pillars.push({p:[x+dx,h*.5+ground,z+d*.55],s:[.18,h,.18]});
 }
 instances(T,root,new T.BoxGeometry(1,1,1),mat.stone,bodies,'procedural-city-facades');
 instances(T,root,new T.ConeGeometry(.72,1,4),mat.roof,roofs,'procedural-city-roofs');
 instances(T,root,new T.BoxGeometry(1,1,1),mat.roof,bands,'city-cornices');
 instances(T,root,new T.CylinderGeometry(1,1,1,8),mat.roof,pillars,'city-columns');
 instances(T,root,new T.PlaneGeometry(1,1),mat.glass,windows,'emissive-city-windows');
 instances(T,root,new T.BoxGeometry(1,1,1),mat.roof,recess,'recessed-window-bays');
 instances(T,root,new T.BoxGeometry(1,1,1),mat.stone,balconies,'city-balconies');
 instances(T,root,new T.BoxGeometry(1,1,1),mat.roof,details,'facade-pilasters');
 instances(T,root,new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2),mat.roof,domes,'skyline-domes');
}
function foliage(T,root,profile,mat,rng,seed,id){
 const trunks=[],crowns=[];
 for(let i=0;i<profile.foliage;i++){const a=i*2.399+rng()*.2,rad=17+rng()*49,x=Math.sin(a)*rad,z=Math.cos(a)*rad;if(Math.abs(x)<8&&z>-20&&z<31)continue;if(Math.abs(x)<24&&z<-28&&z>-44)continue;const base=artTerrainHeight(id,x,z,seed),h=2.4+rng()*4.6;if(WORLD_ART[id].trees==='sparse'&&i%3!==0)continue;
  trunks.push({p:[x,base+h*.5,z],s:[.11,h,.11]});
  for(let j=0;j<4;j++){const q=a+j*2.4,broad=WORLD_ART[id].trees==='broadleaf',radius=broad?.7:.16;crowns.push({p:[x+Math.cos(q)*radius,base+h*(.68+j*.085),z+Math.sin(q)*radius],s:[broad?1.25:.82-j*.12,broad?h*.29:h*.33,broad?1.15:.82-j*.12],r:[.2*Math.sin(q),q,.15*Math.cos(q)]});}
 }
 instances(T,root,new T.CylinderGeometry(1,1,1,6),mat.trunk,trunks,'instanced-foliage-trunks');
 instances(T,root,new T.IcosahedronGeometry(1,1),mat.leaf,crowns,'instanced-foliage-canopy');
}
function basin(T,root,s,profile,mat){
 const width=36,depth=11,center=-22;
 const plinth=new T.Mesh(new T.BoxGeometry(width+1,.32,depth+1),mat.stone);plinth.position.set(0,-.08,center);root.add(plinth);
 if(profile.planar){const reflection=new Reflector(new T.PlaneGeometry(width,depth),{clipBias:.004,textureWidth:profile.planar,textureHeight:profile.planar,color:0x789eac});reflection.rotation.x=-Math.PI/2;reflection.position.set(0,.105,center);reflection.name='planar-water-reflector';root.add(reflection);}
 const geom=new T.PlaneGeometry(width,depth,profile.id==='lightweight'?22:44,profile.id==='lightweight'?10:20);geom.rotateX(-Math.PI/2);
 const wave=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0},uColor:{value:new T.Color(s.water)},uAccent:{value:new T.Color(s.accent)},uOpacity:{value:profile.planar?.48:.96}},vertexShader:'uniform float uTime;varying vec3 vP;varying float vWave;void main(){vec3 p=position;float h=.035*sin(p.x*.75+uTime)+.026*cos(p.z*1.08-uTime*.8)+.018*sin((p.x+p.z)*1.8-uTime*1.3)+.012*cos((p.x-p.z)*2.2+uTime*.6);p.y+=h;vP=p;vWave=h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform float uTime;uniform vec3 uColor,uAccent;uniform float uOpacity;varying vec3 vP;varying float vWave;void main(){float fres=pow(1.-abs(normalize(cross(dFdx(vP),dFdy(vP))).y),2.);float rip=sin(vP.x*2.8+sin(vP.z*1.9-uTime*.61)*1.4+uTime*.5)*cos(vP.z*3.2+sin(vP.x*1.6+uTime*.42));float lines=pow(max(0.,rip),8.);float light=clamp(.08+fres*.3+lines*.25+vWave*1.6,0.,.5);gl_FragColor=vec4(mix(uColor,uAccent,light),uOpacity);}'});
 const water=new T.Mesh(geom,wave);water.name='ocean-spectrum-resonance-basin';water.position.set(0,.16,center);water.renderOrder=3;root.add(water);
 return t=>wave.uniforms.uTime.value=t;
}
function atmosphere(T,root,s,profile,rng){
 const skyPoints=new Float32Array(750*3);for(let i=0;i<750;i++){let a=rng()*Math.PI*2,h=26+rng()*75,r=85+rng()*95;skyPoints.set([Math.sin(a)*r,h,Math.cos(a)*r],i*3);}
 const skyGeo=new T.BufferGeometry();skyGeo.setAttribute('position',new T.BufferAttribute(skyPoints,3));const stars=new T.Points(skyGeo,new T.PointsMaterial({color:0xcbe5ff,size:.32,transparent:true,opacity:.75,depthWrite:false}));stars.name='star-field';root.add(stars);
 const orb=new T.Mesh(new T.SphereGeometry(3.3,32,20),new T.MeshBasicMaterial({color:s.light}));orb.position.set(-23,31,-69);orb.name='celestial-light';root.add(orb);
 const halo=new T.Mesh(new T.TorusGeometry(4.1,.065,8,60),new T.MeshBasicMaterial({color:s.accent,transparent:true,opacity:.7}));halo.position.copy(orb.position);root.add(halo);
 const p=new Float32Array(profile.particles*3),orig=new Float32Array(profile.particles*3),speed=new Float32Array(profile.particles);for(let i=0;i<profile.particles;i++){p.set([(rng()-.5)*92,rng()*17,(rng()-.5)*92],i*3);speed[i]=.1+rng()*.5;}orig.set(p);
 const particleGeo=new T.BufferGeometry();particleGeo.setAttribute('position',new T.BufferAttribute(p,3));const particles=new T.Points(particleGeo,new T.PointsMaterial({color:s.accent,size:profile.id==='lightweight'?.1:.17,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending}));particles.name='particle-simulation';root.add(particles);
 const rayMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uTime:{value:0},uColor:{value:new T.Color(s.accent)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float uTime;uniform vec3 uColor;void main(){float radial=1.-smoothstep(.07,.95,length(p.xz));float vertical=1.-smoothstep(.4,1.,abs(p.y)/10.);float wave=.55+.45*sin(p.y*.8+uTime*.5);gl_FragColor=vec4(uColor,radial*vertical*wave*.07);}'});
 for(let i=0;i<profile.beams;i++){const m=new T.Mesh(new T.CylinderGeometry(.06,1.0,20,12,3,true),rayMat);m.position.set(-19+i*(38/(Math.max(1,profile.beams-1))),10,-26);m.rotation.z=(i-profile.beams/2)*.05;m.name='volumetric-light-god-ray';root.add(m);}
 const volumes=[];
 if(profile.volumeSteps){const volume=(name,position,scale,opacity)=>{const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uColor:{value:new T.Color(s.fog)},uOpacity:{value:opacity}},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vP;uniform float uTime;uniform vec3 uColor;uniform float uOpacity;void main(){float sum=0.;for(int i=0;i<'+profile.volumeSteps+';i++){vec3 p=vP+vec3(float(i)*.12,uTime*.01,float(i)*.05);float n=sin(p.x*7.+sin(p.z*4.))*cos(p.y*8.+p.z*3.);sum+=smoothstep(.08,.75,n);}float d=sum/'+profile.volumeSteps+'.;float fade=1.-smoothstep(.25,1.,abs(vP.y));gl_FragColor=vec4(uColor,d*fade*uOpacity);}'});
  const mesh=new T.Mesh(new T.SphereGeometry(1,24,12),m);mesh.name=name;mesh.position.set(...position);mesh.scale.set(...scale);root.add(mesh);volumes.push(m);};
 volume('raymarched-vapor-bank',[0,3,-39],[38,7,19],.16);volume('volumetric-cloud-shell',[0,40,-60],[72,15,40],.19);}
 return (dt,t)=>{for(let i=0;i<profile.particles;i++){const k=i*3;p[k]=orig[k]+Math.sin(t*.23+i)*.55;p[k+1]=(orig[k+1]+t*speed[i])%19;p[k+2]=orig[k+2]+Math.cos(t*.18+i)*.4;}particleGeo.attributes.position.needsUpdate=true;rayMat.uniforms.uTime.value=t;for(const m of volumes)m.uniforms.uTime.value=t;};
}
// The Harbor keeps its authored scenery; other domains use the same renderer
// contracts with deterministic domain-specific geometry.
export function buildWorldEnvironment(root,T,id,profile=QUALITY_PROFILES.lightweight){
 if(id==='commons')throw new Error('Shamayim Harbor uses its authored environment adapter');
 const spec=worldVisual(id),rng=seededRandom(id),group=new T.Group();group.name='environment-'+id;root.add(group);
 const mats=createWorldMaterials(T,id,profile),seed=terrain(T,group,id,profile,mats);
 city(T,group,spec,profile,mats,rng,id);foliage(T,group,profile,mats,rng,seed,id);
 const wave=basin(T,group,spec,profile,mats),sky=atmosphere(T,group,spec,profile,rng);
 return {group,update:(dt,t)=>{wave(t);sky(dt,t);}};
}
