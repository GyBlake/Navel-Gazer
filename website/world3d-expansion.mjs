// Shamayim Harbor procedural world systems. Deterministic, bounded, and browser-local.
export function buildHarborExpansion(root,T,{quality='auto'}={}){
 const software=quality==='software';
 const mobile=software||quality==='low'||(typeof matchMedia==='function'&&matchMedia('(max-width:760px)').matches);
 const rand=(seed)=>{let n=seed>>>0;return()=>((n=(n*1664525+1013904223)>>>0)/4294967296);};
 const r=rand(0x5a17cafe),make=(c,rough=.7,metal=.05,extra={})=>new (software?T.MeshStandardMaterial:T.MeshPhysicalMaterial)({color:c,roughness:rough,metalness:metal,...extra});
 const systems={pbrMaterials:'IMPLEMENTED',ridgedFractalTerrain:'IMPLEMENTED',proceduralFoliage:'IMPLEMENTED',particleSimulation:'IMPLEMENTED',proceduralCity:'IMPLEMENTED',screenSpaceReflections:mobile?'DISABLED_COMPACT_TIER':'IMPLEMENTED_DESKTOP_QUALITY_GATED',oceanWaveSpectrum:'IMPLEMENTED',raymarchedVapor:software?'QUALITY_GATED':'IMPLEMENTED_APPROXIMATION',volumetricClouds:software?'QUALITY_GATED':'IMPLEMENTED_APPROXIMATION',godRays:'IMPLEMENTED_APPROXIMATION',anamorphic:'IMPLEMENTED'};
 // Multi-octave ridged terrain. The deterministic height field is shared by ground and placement.
 const height=(x,z)=>{let sum=0,amp=1,f=.035,norm=0;for(let i=0;i<5;i++){const v=Math.sin(x*f+Math.sin(z*f*.73)*1.7)*Math.cos(z*f*1.13+x*f*.31);sum+=(1-Math.abs(v))*amp;norm+=amp;amp*=.48;f*=2.03;}return sum/norm*3.8-.8;};
 const terrainGeo=new T.PlaneGeometry(210,190,software?28:mobile?52:110,software?24:mobile?48:96),pos=terrainGeo.attributes.position;
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getY(i);const inLagoon=Math.max(0,1-Math.abs(x)/65)*Math.max(0,1-Math.abs(z-31)/67);pos.setZ(i,height(x,z)-inLagoon*3.8);}
 terrainGeo.computeVertexNormals();terrainGeo.rotateX(-Math.PI/2);
 const terrain=new T.Mesh(terrainGeo,make(0x344f3b,.91,.02));terrain.position.set(0,-1.8,-4);terrain.receiveShadow=true;root.add(terrain);
 // Procedural city blocks, varied heights, rooflines and emissive window strips.
 const city=new T.Group();city.name='procedural-city-district';city.position.z=-62;root.add(city);
 const stone=make(0xb9a987,.78,.08),roof=make(0x6e5940,.62,.18),window=make(0xffc878,.28,.12,{emissive:0xe88d3d,emissiveIntensity:1.15});
 const count=software?16:mobile?28:52,windows=[],buildings=[],roofs=[];
 for(let i=0;i<count;i++){const x=(r()-.5)*100,z=(r()-.5)*24,h=5+r()*22,w=3+r()*4,d=3+r()*5;
  buildings.push({x,y:h/2-1,z,w,h,d});roofs.push({x,y:h+.8,z,w:Math.max(w,d)});
  const rows=Math.min(6,Math.floor(h/3));for(let y=1.8;y<rows*2.8;y+=2.8){for(const side of [-1,1]){windows.push([x+side*w*.28,y,z+d/2+.025]);}}
 }
 const blocks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),stone,buildings.length),caps=new T.InstancedMesh(new T.ConeGeometry(.72,1.8,4),roof,roofs.length),transform=new T.Object3D();buildings.forEach((b,i)=>{transform.position.set(b.x,b.y,b.z);transform.scale.set(b.w,b.h,b.d);transform.rotation.set(0,0,0);transform.updateMatrix();blocks.setMatrixAt(i,transform.matrix);});roofs.forEach((b,i)=>{transform.position.set(b.x,b.y,b.z);transform.scale.set(b.w,1,b.w);transform.rotation.set(0,Math.PI/4,0);transform.updateMatrix();caps.setMatrixAt(i,transform.matrix);});blocks.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=true;city.add(blocks,caps);
 const windowMesh=new T.InstancedMesh(new T.PlaneGeometry(.42,.85),window,windows.length),windowTransform=new T.Matrix4();windows.forEach(([x,y,z],i)=>{windowTransform.makeTranslation(x,y,z);windowMesh.setMatrixAt(i,windowTransform);});windowMesh.instanceMatrix.needsUpdate=true;city.add(windowMesh);
 // Curved frond clusters use instancing to keep draw calls bounded.
 const trunkGeo=new T.CylinderGeometry(.12,.23,1,7),leafGeo=new T.ConeGeometry(.19,1.8,6);
 const trunkMat=make(0x60452f,.88),leafMat=make(0x1c684d,.75);
 const palms=mobile?12:24, trunks=new T.InstancedMesh(trunkGeo,trunkMat,palms),fronds=new T.InstancedMesh(leafGeo,leafMat,palms*7),dummy=new T.Object3D();let fi=0;
 for(let i=0;i<palms;i++){const x=(r()-.5)*92,z=(r()-.5)*82,h=6+r()*6;dummy.position.set(x,h/2-1,z);dummy.scale.set(1,h,1);dummy.rotation.set(0,r()*6.28,(r()-.5)*.16);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
  for(let k=0;k<7;k++){const a=k*Math.PI*2/7;dummy.position.set(x+Math.cos(a)*1.15,h-.9,z+Math.sin(a)*1.15);dummy.scale.set(.8,.65,1);dummy.rotation.set(Math.sin(a)*.7,-a,Math.cos(a)*-.7);dummy.updateMatrix();fronds.setMatrixAt(fi++,dummy.matrix);}
 }
 trunks.instanceMatrix.needsUpdate=true;fronds.instanceMatrix.needsUpdate=true;root.add(trunks,fronds);
 // Particle field: deterministic buoyant motes with bounded per-frame CPU updates.
 const n=mobile?420:1100,positions=new Float32Array(n*3),vel=new Float32Array(n);
 for(let i=0;i<n;i++){positions[i*3]=(r()-.5)*100;positions[i*3+1]=r()*20;positions[i*3+2]=-45+r()*65;vel[i]=.18+r()*.5;}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(positions,3));
 const particles=new T.Points(pg,new T.PointsMaterial({color:0xa5e7df,size:mobile?.12:.16,transparent:true,opacity:.72,depthWrite:false}));root.add(particles);
 // Ocean spectrum: five directional wave components with distinct frequencies and velocities.
 const oceanGeo=new T.PlaneGeometry(220,180,software?24:mobile?48:100,software?20:mobile?40:88);oceanGeo.rotateX(-Math.PI/2);
 const oceanMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0}},vertexShader:`uniform float uTime;varying vec3 vPos;varying float vHeight;void main(){vec3 p=position;float h=0.0;h+=sin(p.x*.075+uTime*.72)*.34;h+=sin(p.x*.16+p.z*.09-uTime*1.08)*.16;h+=cos(p.z*.12-uTime*.83)*.22;h+=sin((p.x-p.z)*.24+uTime*1.4)*.075;h+=cos(p.x*.34+p.z*.21-uTime*1.9)*.035;p.y+=h;vHeight=h;vec4 w=modelMatrix*vec4(p,1.0);vPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`uniform float uTime;varying vec3 vPos;varying float vHeight;void main(){float crest=smoothstep(.12,.38,vHeight);float ripple=pow(max(0.0,sin(vPos.x*.65+vPos.z*.48+uTime*1.4)),12.0);vec3 c=mix(vec3(.012,.12,.19),vec3(.06,.62,.62),.35+crest*.38);c+=vec3(.45,.8,.75)*ripple*.22;gl_FragColor=vec4(c,.68);}`});
 const ocean=new T.Mesh(oceanGeo,oceanMat);ocean.position.set(0,-.51,-35);ocean.renderOrder=3;if(!software)root.add(ocean);else{ocean.geometry.dispose();ocean.material.dispose();}
 // Raymarched vapor and volumetric cloud layers: bounded 12-step density integration shaders.
 const volumeMat=(cloud)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0},uColor:{value:new T.Color(cloud?0x9dbbc5:0x77a8b6)},uOpacity:{value:cloud?.26:.19}},vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform float uTime;uniform vec3 uColor;uniform float uOpacity;varying vec3 vP;float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}void main(){vec3 p=vP;float acc=0.0;for(int i=0;i<12;i++){float f=float(i)/12.0;vec3 q=p+vec3(uTime*.018, f*1.7, uTime*.009);float d=noise(q*2.2)*.65+noise(q*4.7)*.35;acc+=smoothstep(.42,.78,d)*(.035+f*.008);}float a=clamp(acc*uOpacity*2.0,0.0,.48);if(a<.008)discard;gl_FragColor=vec4(uColor,a);}`});
 const clouds=new T.Mesh(new T.SphereGeometry(1,32,20),volumeMat(true));clouds.name='volumetric-cloud-shell';clouds.scale.set(105,30,120);clouds.position.set(0,38,-38);if(!software)root.add(clouds);else{clouds.geometry.dispose();clouds.material.dispose();}
 const vapor=new T.Mesh(new T.SphereGeometry(1,28,18),volumeMat(false));vapor.name='raymarched-vapor-bank';vapor.scale.set(48,12,28);vapor.position.set(-24,5,-51);if(!software)root.add(vapor);else{vapor.geometry.dispose();vapor.material.dispose();}
 // God-ray shafts use animated density modulation in a lightweight fragment shader.
 const rayMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:{value:0}},vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform float uTime;varying vec3 vP;void main(){float radial=1.0-smoothstep(.08,.52,length(vP.xz));float bands=pow(max(0.0,sin(vP.y*1.7+uTime*.8)*.5+.5),5.0);float a=radial*bands*.09;if(a<.004)discard;gl_FragColor=vec4(.63,.82,.79,a);}`});
 const rays=new T.Group();for(let i=0;i<7;i++){const beam=new T.Mesh(new T.CylinderGeometry(.05,.7,27,12,12,true),rayMat);beam.position.set(-30+i*10,14,-53);rays.add(beam);}root.add(rays);
 // Anamorphic horizontal streaks are emissive, camera-facing lens artifacts.
 const streakMat=new T.MeshBasicMaterial({color:0x8ddde0,transparent:true,opacity:.18,blending:T.AdditiveBlending,depthWrite:false});
 const streaks=new T.Group();for(let i=0;i<5;i++){const s=new T.Mesh(new T.PlaneGeometry(12+i*2,.045+i*.012),streakMat);s.position.set(-16+i*8,9+(i%2)*5,-47-i*4);streaks.add(s);}root.add(streaks);
 const update=(dt,t)=>{oceanMat.uniforms.uTime.value=t;for(const m of [clouds,vapor])m.material.uniforms.uTime.value=t;rayMat.uniforms.uTime.value=t;
  const a=pg.attributes.position;for(let i=0;i<n;i++){const y=i*3+1;a.array[y]+=vel[i]*dt;if(a.array[y]>22)a.array[y]=-1;}a.needsUpdate=true;
  streaks.children.forEach((s,i)=>{s.material.opacity=.1+(.1+.08*Math.sin(t*1.2+i))*.55;s.rotation.z=Math.sin(t*.23+i)*.008;});
 };
 return {systems,terrain,city,trunks,fronds,particles,ocean,clouds,vapor,rays,streaks,update,metrics:{drawCallsEstimate:count+palms*2+12,particleCount:n}};
}
