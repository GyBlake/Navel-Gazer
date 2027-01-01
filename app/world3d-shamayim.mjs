// Shamayim Harbor: a procedural cinematic environment for the Nexus browser runtime.
import {Reflector} from 'three/addons/objects/Reflector.js';
import {buildHarborExpansion} from './world3d-expansion.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function buildShamayimHarbor(root,T,{quality="auto"}={}){
  const software=quality==="software",compact=software||quality==="low"||(typeof window!=='undefined'&&window.innerWidth<760);
  const mat=(color,roughness=.55,metalness=.05,extra={})=>software?new T.MeshStandardMaterial({color,roughness,metalness,...Object.fromEntries(Object.entries(extra).filter(([key])=>!['transmission','thickness','ior'].includes(key)))}):new T.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.22,clearcoatRoughness:.3,...extra});
  const gold=mat(0xd6ad62,.24,.78),stone=mat(0xc6b58e,.82),white=mat(0xf0e6cf,.3,.12),dark=mat(0x172a31,.35,.2),leaf=mat(0x174e42,.72),wood=mat(0x60452f,.75),glass=mat(0x7ec9dc,.14,.35,{transmission:software?0:.15,transparent:true,opacity:.88});
  // Deterministic procedural PBR surface set: albedo, roughness and height detail.
  function makeSurfaceSet(base,variation,repeatX=4,repeatY=4){
    const size=software?64:128,canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size),height=new Uint8Array(size*size);let n=base>>>0;
    const random=()=>((n=(n*1664525+1013904223)>>>0)/4294967296);
    for(let i=0;i<size*size;i++){const grain=(random()-.5)*variation,vein=(Math.sin((i%size)*.21+Math.floor(i/size)*.035)+Math.sin(Math.floor(i/size)*.14))*.5;const v=clamp(vein*variation*.55+grain,-variation,variation),k=i*4;image.data[k]=clamp(((base>>16)&255)+v,0,255);image.data[k+1]=clamp(((base>>8)&255)+v,0,255);image.data[k+2]=clamp((base&255)+v,0,255);image.data[k+3]=255;height[i]=clamp(128+v*2+vein*variation,0,255);}
    ctx.putImageData(image,0,0);const albedo=new T.CanvasTexture(canvas);albedo.colorSpace=T.SRGBColorSpace;albedo.wrapS=albedo.wrapT=T.RepeatWrapping;albedo.repeat.set(repeatX,repeatY);albedo.anisotropy=4;
    const mapCanvas=document.createElement('canvas');mapCanvas.width=mapCanvas.height=size;const mapCtx=mapCanvas.getContext('2d'),rough=mapCtx.createImageData(size,size),bump=mapCtx.createImageData(size,size);
    for(let i=0;i<size*size;i++){const k=i*4;rough.data[k]=rough.data[k+1]=rough.data[k+2]=clamp(180+random()*65,0,255);rough.data[k+3]=255;const v=height[i];bump.data[k]=bump.data[k+1]=bump.data[k+2]=v;bump.data[k+3]=255;}
    mapCtx.putImageData(rough,0,0);const roughnessMap=new T.CanvasTexture(mapCanvas);roughnessMap.wrapS=roughnessMap.wrapT=T.RepeatWrapping;roughnessMap.repeat.set(repeatX,repeatY);
    const bumpCanvas=document.createElement('canvas');bumpCanvas.width=bumpCanvas.height=size;bumpCanvas.getContext('2d').putImageData(bump,0,0);const bumpMap=new T.CanvasTexture(bumpCanvas);bumpMap.wrapS=bumpMap.wrapT=T.RepeatWrapping;bumpMap.repeat.set(repeatX,repeatY);
    return {map:albedo,roughnessMap,bumpMap};
  }
  Object.assign(stone,makeSurfaceSet(0xc6b58e,17,5,5),{bumpScale:.075,roughness:.84,...(software?{}:{clearcoat:.08})});
  Object.assign(wood,makeSurfaceSet(0x60452f,24,3,7),{bumpScale:.12,roughness:.72,...(software?{}:{clearcoat:.12})});

  const add=(geo,m,x,y,z,parent=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
  const group=(x=0,y=0,z=0,parent=root)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
  // Deep lagoon with a moving, Fresnel-lit surface.
  const waterGeo=new T.PlaneGeometry(260,220,software?24:compact?48:100,software?24:compact?48:100);waterGeo.rotateX(-Math.PI/2);
  const water=mat(0x087d91,.19,.32,{transparent:true,opacity:.94});
  const sea=add(waterGeo,water,0,-.72,-35);sea.receiveShadow=true;
  // Planar water reflection, kept at a bounded 512px target for browser budgets.
  if(!software){const reflection=new Reflector(new T.PlaneGeometry(170,130),{clipBias:.003,textureWidth:compact?256:512,textureHeight:compact?256:512,color:0x8bbfc2});
  reflection.rotation.x=-Math.PI/2;reflection.position.set(0,-.635,-35);reflection.renderOrder=1;root.add(reflection);}

  const waveGeo=new T.PlaneGeometry(230,190,software?28:compact?56:110,software?24:compact?44:90);waveGeo.rotateX(-Math.PI/2);
  const waveMat=new T.ShaderMaterial({transparent:true,uniforms:{uTime:{value:0},uDeep:{value:new T.Color(0x063c58)},uShallow:{value:new T.Color(0x27c7c1)}},vertexShader:`uniform float uTime; varying vec3 vWorld; varying float vWave; void main(){vec3 p=position; float w=sin(p.x*.12+uTime*1.1)*.11+cos(p.z*.16-uTime*.8)*.075+sin((p.x+p.z)*.055+uTime*.65)*.09+sin((p.x-p.z)*.31-uTime*.6)*.035; p.y+=w; vWave=w; vec4 world=modelMatrix*vec4(p,1.0); vWorld=world.xyz; gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`uniform vec3 uDeep; uniform vec3 uShallow; uniform float uTime; varying vec3 vWorld; varying float vWave; void main(){float bands=sin(vWorld.x*.24+sin(vWorld.z*.21+uTime*.69)*1.6+uTime*.8)*cos(vWorld.z*.27-uTime*.43); float fres=pow(1.0-abs(normalize(cross(dFdx(vWorld),dFdy(vWorld))).y),2.0); vec3 c=mix(uDeep,uShallow,clamp(.22+bands*.16+fres*.42+vWave*.36,0.0,1.0)); float ripple=sin(vWorld.x*1.7+sin(vWorld.z*1.3-uTime*.5)*1.8+uTime*.7)*cos(vWorld.z*2.2+sin(vWorld.x*.9+uTime*.42)); float glint=pow(max(0.0,ripple),11.0); c+=vec3(.55,.8,.72)*glint*.29; gl_FragColor=vec4(c,.72);}`,side:T.DoubleSide,depthWrite:false});
  const waves=add(waveGeo,waveMat,0,-.57,-35);waves.renderOrder=2;
  // Crescent beach and pale limestone harbor foundations.
  const shore=add(new T.CylinderGeometry(49,54,2.1,96),stone,0,-1.7,-53);shore.scale.set(1.85,1,1.05);
  const promenade=add(new T.TorusGeometry(37,.55,10,120,Math.PI*1.15),gold,0,-.35,-37);promenade.rotation.x=Math.PI/2;promenade.rotation.z=Math.PI*.92;
  // Moon, halo and a field of distant stars.
  const moon=add(new T.SphereGeometry(5.4,48,40),mat(0xffe5ad,.3,.02,{emissive:0x9c6931,emissiveIntensity:.22}),24,28,-74);
  const moonLight=new T.PointLight(0xffdca0,115,170,1.7);moonLight.position.set(24,26,-67);if(!software)root.add(moonLight);
  const halo=add(new T.TorusGeometry(7.3,.075,8,100),gold,24,28,-74);halo.rotation.x=.28;halo.rotation.y=.38;
  const starGeo=new T.BufferGeometry(),starPos=[];let seed=811;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<520;i++)starPos.push((rnd()-.5)*210,18+rnd()*75,-100-rnd()*95);starGeo.setAttribute('position',new T.Float32BufferAttribute(starPos,3));root.add(new T.Points(starGeo,new T.PointsMaterial({color:0xd9eaff,size:.42,transparent:true,opacity:.82,sizeAttenuation:true})));
  // Harbor city: layered towers, balconies, arches, warm windows and bridges.
  const city=group(0,0,-57),cityWindows=[];
  for(let i=0;i<13;i++){const x=-48+i*8,depth=4+(i%3)*2,h=9+(i*7%15);const b=add(new T.BoxGeometry(5.4,h,depth),i%3===0?white:stone,x,h/2-0.25,(i%2)*-5,city);b.material= i%3===0?white:stone;
    const roof=add(new T.ConeGeometry(3.9,2.6,8),gold,x,h+1,(i%2)*-5,city);
    for(let y=2;y<h-1;y+=2.5)for(let wx=-1;wx<=1;wx+=2){cityWindows.push([x+wx*1.35,y,(i%2)*-5+depth/2+.035]);}
    const balcony=add(new T.BoxGeometry(6,.16,depth+.5),gold,x,Math.max(2,h*.55),(i%2)*-5,city);
  }
  const windowMesh=new T.InstancedMesh(new T.PlaneGeometry(.72,1.05),mat(0xffd38a,.35,.1,{emissive:0xd58a37,emissiveIntensity:.9}),cityWindows.length),windowMatrix=new T.Matrix4();cityWindows.forEach(([x,y,z],i)=>{windowMatrix.makeTranslation(x,y,z);windowMesh.setMatrixAt(i,windowMatrix);});windowMesh.instanceMatrix.needsUpdate=true;city.add(windowMesh);
  // Foreground platform keeps the entrance walkable, without hiding the lagoon.
  add(new T.CylinderGeometry(11,12,.65,48),stone,0,-.34,9);
  // Signature palace with twin towers and open arcade.
  const palace=group(0,0,-43);
  add(new T.BoxGeometry(27,10,8),white,0,5,0,palace);
  add(new T.BoxGeometry(31,.5,9),gold,0,10.1,0,palace);
  for(const x of [-11,-5,0,5,11]){const col=add(new T.CylinderGeometry(.42,.52,8,18),gold,x,4.1,4.1,palace);const cap=add(new T.SphereGeometry(.58,16,10),white,x,8.3,4.1,palace);}
  for(const x of [-10,10]){add(new T.CylinderGeometry(1.8,2.1,17,20),white,x,8.5,-1,palace);add(new T.ConeGeometry(2.7,5.5,24),gold,x,20,-1,palace);add(new T.SphereGeometry(.42,16,12),gold,x,23,-1,palace);}
  for(let x=-9;x<=9;x+=3){const arch=add(new T.TorusGeometry(1.2,.13,8,32,Math.PI),gold,x,3.5,4.16,palace);arch.rotation.z=Math.PI;}
  // Docks, moored vessels and lanterns.
  for(let i=0;i<4;i++){const z=-17-i*10,x=-24+i*16;const pier=add(new T.BoxGeometry(7,.7,17),wood,x,-.15,z);for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2)add(new T.CylinderGeometry(.17,.2,2.6,8),gold,x+j*3.1,-1.1,z+k*7.4);}
  function boat(x,z,s=1){const g=group(x,-.15,z);const hull=add(new T.CapsuleGeometry(1.3,6.2,5,12),dark,0,0,0,g);hull.rotation.z=Math.PI/2;hull.scale.set(s,.55*s,.9*s);const deck=add(new T.BoxGeometry(5*s,1.2*s,2.6*s),white,0,.7*s,0,g);for(const dx of [-1.2,1.2])add(new T.CylinderGeometry(.08,.1,5*s,8),gold,dx,3*s,0,g);const mast=add(new T.CylinderGeometry(.07,.12,7*s,8),gold,0,4*s,0,g);const sail=add(new T.PlaneGeometry(3*s,4*s),white,.3*s,4.5*s,0,g);sail.rotation.y=-.2;return g;}
  const boats=[boat(-34,-12,.95),boat(32,-22,.78),boat(-5,-4,.55)];
  // Palms with curved trunks, layered fronds and warm ground lanterns.
  function palm(x,z,h=10){const g=group(x,-.4,z);const trunk=add(new T.CylinderGeometry(.24,.42,h,10),wood,0,h/2,0,g);trunk.rotation.z=-.08;for(let k=0;k<9;k++){const a=k*Math.PI*2/9,fr=add(new T.ConeGeometry(.48,h*.43,7),leaf,Math.cos(a)*1.65,h*.94+Math.sin(a)*.35,Math.sin(a)*1.65,g);fr.scale.set(.8,.2,1.9);fr.rotation.z=Math.cos(a)*-.35;fr.rotation.y=-a;}const lamp=add(new T.SphereGeometry(.34,12,10),mat(0xffc66e,.25,.1,{emissive:0xff9b39,emissiveIntensity:1.7}),0,1.1,0,g);const light=new T.PointLight(0xffb85c,4,10);light.position.set(0,1.3,0);if(!software)g.add(light);}
  for(const p of [[-43,8,12],[-34,17,10],[-45,-19,11],[42,8,13],[36,19,10],[46,-17,12],[27,13,9]])palm(...p);
  // Luminous crystalline dolphin companion, built from articulated smooth forms.
  const dolphin=group(11,4,-14);
  const crystal=mat(0x61d9ee,.13,.42,{transparent:true,opacity:.92,transmission:software?0:.32,thickness:1.1,ior:1.32,emissive:0x075d91,emissiveIntensity:.38,...(software?{}:{clearcoat:1,clearcoatRoughness:.14,iridescence:.65,iridescenceIOR:1.33})});
  const body=add(new T.SphereGeometry(1,software?20:48,software?14:32),crystal,0,0,0,dolphin);body.scale.set(5.5,1.55,1.65);body.rotation.z=-.12;
  const belly=add(new T.SphereGeometry(1,32,20),mat(0xc8f4ed,.22,.12,{emissive:0x397b8b,emissiveIntensity:.2}),.1,-.65,.08,dolphin);belly.scale.set(4.6,.75,1.35);
  const rostrum=add(new T.ConeGeometry(.75,4.1,32),crystal,5.1,-.25,0,dolphin);rostrum.rotation.z=-Math.PI/2;rostrum.scale.set(.72,.55,.7);
  const dorsal=add(new T.ConeGeometry(1.55,3.4,4),crystal,-.1,1.55,0,dolphin);dorsal.rotation.z=-.15;dorsal.scale.set(.8,1,.85);
  const flippers=[];for(const side of [-1,1]){const fin=add(new T.ConeGeometry(.9,3.3,4),crystal,1,-1.15,side*1.05,dolphin);fin.rotation.z=side*.65;fin.rotation.x=side*.4;flippers.push({fin,side});const eye=add(new T.SphereGeometry(.19,20,16),mat(0x061c31,.08,.2,{emissive:0x1b8db7,emissiveIntensity:.7}),3.2,.42,side*1.34,dolphin);const glint=add(new T.SphereGeometry(.06,12,10),white,3.24,.49,side*1.48,dolphin);}
  const tail=group(-5.1,0,0,dolphin);const fluke1=add(new T.ConeGeometry(1.1,3.4,4),crystal,-.7,.65,.8,tail);fluke1.rotation.z=-.9;const fluke2=add(new T.ConeGeometry(1.1,3.4,4),crystal,-.7,.65,-.8,tail);fluke2.rotation.z=-.9;
  // Gold filigree, luminous seams and floating motes.
  for(let i=0;i<7;i++){const line=add(new T.TorusGeometry(1,.035,6,64),gold,-2.8+i*.9,.15,0,dolphin);line.scale.set(1.1,1.65,.8);line.rotation.y=Math.PI/2;}
  const moteGeometry=new T.IcosahedronGeometry(.095,1),moteMaterial=new T.MeshBasicMaterial({color:0x9deeff}),motesObj=new T.InstancedMesh(moteGeometry,moteMaterial,160),moteDummy=new T.Object3D();for(let i=0;i<160;i++){const a=rnd()*Math.PI*2,r=3+rnd()*8;moteDummy.position.set(Math.cos(a)*r,rnd()*8-2,Math.sin(a)*r-12);const s=.45+rnd()*1.1;moteDummy.scale.setScalar(s);moteDummy.updateMatrix();motesObj.setMatrixAt(i,moteDummy.matrix);}motesObj.instanceMatrix.needsUpdate=true;root.add(motesObj);
  // Reflected light columns and foreground glimmer.
  const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uColor:{value:new T.Color(0x72d9e8)},uPulse:{value:0}},vertexShader:'varying vec3 vLocal;void main(){vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 uColor;uniform float uPulse;varying vec3 vLocal;void main(){float radial=1.0-smoothstep(.04,.42,length(vLocal.xz));float height=abs(vLocal.y)/12.0;float vertical=1.0-smoothstep(.72,1.0,height);float shafts=pow(max(0.0,sin(vLocal.y*1.8+uPulse)*.5+.5),5.0);float alpha=(.018+shafts*.04)*radial*vertical;gl_FragColor=vec4(uColor,alpha);}' });for(let i=0;i<8;i++){const x=-30+i*8;const beam=add(new T.CylinderGeometry(.06,.42,24,16,12,true),beamMaterial,x,11,-51);beam.material.depthWrite=false;}
  const glows=[];for(const [x,z] of [[-21,-24],[19,-29],[-38,-42],[38,-44]]){if(software)continue;const l=new T.PointLight(0x5bcde5,12,28);l.position.set(x,5,z);root.add(l);glows.push(l);}
  const expansion=buildHarborExpansion(root,T,{quality:software?'software':compact?'low':'auto'});
  root.userData.harborSystems=expansion.systems;
  root.userData.harborUpdate=(dt,t)=>{expansion.update(dt,t);waveMat.uniforms.uTime.value=t;beamMaterial.uniforms.uPulse.value=t;waves.position.y=-.55+Math.sin(t*.7)*.025;dolphin.position.y=4+Math.sin(t*1.25)*.7;dolphin.position.x=11+Math.sin(t*.32)*1.3;dolphin.rotation.z=Math.sin(t*.8)*.035;tail.rotation.y=Math.sin(t*2.1)*.34;for(const {fin,side} of flippers)fin.rotation.x=side*(.4+.16*Math.sin(t*2.1+.4));for(let i=0;i<boats.length;i++){boats[i].position.y=-.15+Math.sin(t*.8+i)*.08;boats[i].rotation.z=Math.sin(t*.5+i)*.018;}for(let i=0;i<glows.length;i++)glows[i].intensity=10+Math.sin(t*1.7+i)*3;};
  return {dolphin,water:waves,city,palace};
}
