// Canonical visual contracts shared by local and public Nexus entrypoints.
// A feature in a profile is not evidence that a device can render it fast.
export const GRAPHICS_RUBRIC=Object.freeze([
 'proceduralInstancing','emissiveBloom','volumetricLight','colorGrading','pbrTextures',
 'clearCoat','planarReflection','pbrMaterials','ridgedFractalTerrain','proceduralFoliage',
 'particleSimulation','proceduralCity','screenSpaceReflections','oceanWaveSpectrum',
 'raymarchedVapor','volumetricClouds','godRays','anamorphic'
]);
const approximate=new Set(['volumetricLight','raymarchedVapor','volumetricClouds','godRays']);
const profiles={
 lightweight:{id:'lightweight',label:'Lightweight',dpr:.85,fps:30,subdivisions:36,city:20,foliage:36,particles:240,textureSize:64,shadows:false,post:false,ssr:false,planar:0,physical:false,volumeSteps:0,beams:3},
 balanced:{id:'balanced',label:'Balanced',dpr:1.15,fps:30,subdivisions:64,city:38,foliage:70,particles:650,textureSize:128,shadows:true,post:true,ssr:false,planar:256,physical:true,volumeSteps:6,beams:5},
 cinematic:{id:'cinematic',label:'Cinematic',dpr:1.5,fps:60,subdivisions:100,city:65,foliage:120,particles:1200,textureSize:128,shadows:true,post:true,ssr:true,planar:512,physical:true,volumeSteps:12,beams:8}
};
export const QUALITY_PROFILES=Object.freeze(Object.fromEntries(Object.entries(profiles).map(([k,v])=>[k,Object.freeze(v)])));
export function selectGraphicsProfile({requested='auto',width=1280,cores=8,software=false,reducedMotion=false}={}){
 if(software||width<640||cores<=3)return QUALITY_PROFILES.lightweight;
 if(requested==='lightweight')return QUALITY_PROFILES.lightweight;
 if(width<900||cores<=4||reducedMotion)return QUALITY_PROFILES.balanced;
 return requested==='cinematic'||requested==='high'?QUALITY_PROFILES.cinematic:QUALITY_PROFILES.balanced;
}
export function graphicsCoverage(profile){
 const gated={emissiveBloom:!profile.post,colorGrading:!profile.post,clearCoat:!profile.physical,planarReflection:!profile.planar,screenSpaceReflections:!profile.ssr,raymarchedVapor:!profile.volumeSteps,volumetricClouds:!profile.volumeSteps,anamorphic:!profile.post};
 return Object.freeze(Object.fromEntries(GRAPHICS_RUBRIC.map(key=>[key,gated[key]?'QUALITY_GATED':approximate.has(key)?'PROCEDURAL_APPROXIMATION':'ENABLED'])));
}
// Distinct material and atmospheric palettes, not recolored copies of the same
// landmark: each architectural grammar drives generation and its water setting.
const visuals={
 gate:{name:'Nexus Gate',sky:0x071727,fog:0x122f3a,ground:0x334d45,stone:0x49686a,roof:0x203b46,accent:0x79efcb,water:0x12626e,leaf:0x2e825f,light:0xcceadf,architecture:'monolith',height:10,radial:true},
 agora:{name:'Agora of Voices',sky:0x272b44,fog:0x665665,ground:0x5c5f57,stone:0xb49c7b,roof:0x855c4c,accent:0xffcb85,water:0x428694,leaf:0x70855a,light:0xffdbb0,architecture:'terrace',height:7},
 forge:{name:'The Living Forge',sky:0x1c101c,fog:0x482637,ground:0x463b42,stone:0x6e5c58,roof:0x302737,accent:0xff8b53,water:0x75566e,leaf:0x704b50,light:0xffb27c,architecture:'industrial',height:14},
 market:{name:'Hall of Weights and Measures',sky:0x10283c,fog:0x31545e,ground:0x4b5b52,stone:0xa1a297,roof:0x375663,accent:0x90ebef,water:0x2b7889,leaf:0x42765f,light:0xf5dfb1,architecture:'arcade',height:8},
 archive:{name:'The Continuity Archive',sky:0x18162f,fog:0x363557,ground:0x3d4055,stone:0x777796,roof:0x2e3553,accent:0xb4a9ed,water:0x4d5f92,leaf:0x536484,light:0xd6caed,architecture:'stack',height:18},
 athenaeum:{name:'The Athenaeum',sky:0x142a42,fog:0x3a526e,ground:0x566573,stone:0xc2c8c9,roof:0x57798f,accent:0xa0dcff,water:0x407ca2,leaf:0x619492,light:0xd3e9ff,architecture:'temple',height:10},
 observatory:{name:'The Celestial Observatory',sky:0x0d102c,fog:0x282c59,ground:0x30394c,stone:0x666581,roof:0x302958,accent:0xbc9eff,water:0x465487,leaf:0x5b6391,light:0xd0c3fa,architecture:'spire',height:18},
 commons:{name:'Shamayim Harbor',sky:0x071b2e,fog:0x173f51,ground:0x344f3b,stone:0xc6b58e,roof:0xd6ad62,accent:0x72d9e8,water:0x087d91,leaf:0x174e42,light:0xffe6bd,architecture:'harbor',height:14},
 workshop:{name:'The Integration Workshop',sky:0x162731,fog:0x3a5156,ground:0x475b50,stone:0x81968d,roof:0x3c4c49,accent:0xffd18a,water:0x598c8a,leaf:0x507e62,light:0xffdfb4,architecture:'hangar',height:9}
};
export const WORLD_VISUALS=Object.freeze(Object.fromEntries(Object.entries(visuals).map(([k,v])=>[k,Object.freeze(v)])));
export function worldVisual(id){if(!Object.hasOwn(WORLD_VISUALS,id))throw new TypeError('Unknown world '+id);return WORLD_VISUALS[id];}
export function seededRandom(seed){let n=2166136261;for(const ch of String(seed))n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
export function ridgedHeight(x,z,seed=0){let sum=0,amp=1,f=.045,norm=0;for(let i=0;i<5;i++){const wave=Math.sin(x*f+seed*.13+Math.sin(z*f*.8)*1.6)*Math.cos(z*f*1.13+x*f*.31);sum+=(1-Math.abs(wave))*amp;norm+=amp;amp*=.47;f*=2.03;}return (sum/norm-.48)*5;}
export function terrainHeight(x,z,seed=0){const r=Math.hypot(x,z);return Math.max(0,Math.min(1,(r-13)/30))*ridgedHeight(x,z,seed)-.5;}
// A device target is independent of effect tier: selecting a lower tier cannot
// lower the acceptance bar. Touch/compact devices target 30, desktop 60.
export function deviceFrameTarget({width=1280,coarsePointer=false}={}){
 return width<900||coarsePointer?30:60;
}
export function computeFrameBudget(profile,{fps,p95FrameMs,drawCalls,triangles,textureCount,targetFps=profile.fps}={}){
 const limits={lightweight:{drawCalls:450,triangles:220000,textureCount:36},balanced:{drawCalls:700,triangles:550000,textureCount:70},cinematic:{drawCalls:1100,triangles:950000,textureCount:100}}[profile.id];
 if(!limits||![30,60].includes(targetFps))throw new TypeError('Known quality tier and 30/60 frame target required');
 // No rounded FPS or 65 percent allowance; p95 also reveals stutter. A known
 // failure remains a failure even if another measurement is absent.
 const finite=v=>Number.isFinite(v)&&v>=0;
 const checks={fps:finite(fps)?fps>=targetFps:null,p95FrameMs:finite(p95FrameMs)?p95FrameMs<=1000/targetFps*1.25:null,
  drawCalls:finite(drawCalls)?drawCalls<=limits.drawCalls:null,triangles:finite(triangles)?triangles<=limits.triangles:null,textureCount:finite(textureCount)?textureCount<=limits.textureCount:null};
 return {status:Object.values(checks).includes(false)?'FAIL':Object.values(checks).includes(null)?'UNMEASURED':'PASS',checks,limits:{...limits,targetFps,p95FrameMs:1000/targetFps*1.25}};
}
// Samples actual completed animation frames; use the high-water mark for draw
// calls and triangles rather than letting one idle frame mask a heavy scene.
export function createFrameMeasurement({windowMs=2000}={}){
 if(!Number.isFinite(windowMs)||windowMs<1000||windowMs>10000)throw new TypeError('Invalid frame sample window');
 let start=null,previous=null,intervals=[],peak={drawCalls:0,triangles:0,textureCount:0};
 const reset=()=>{start=null;previous=null;intervals=[];peak={drawCalls:0,triangles:0,textureCount:0};};
 return {reset,record({now,drawCalls,triangles,textureCount}){
  if(![now,drawCalls,triangles,textureCount].every(x=>Number.isFinite(x)&&x>=0))throw new TypeError('Measured frame fields required');
  if(previous!==null&&now<=previous)throw new TypeError('Frame timestamps must increase');
  for(const [key,value] of Object.entries({drawCalls,triangles,textureCount}))peak[key]=Math.max(peak[key],value);
  if(start===null){start=previous=now;return null;}
  intervals.push(now-previous);previous=now;
  if(now-start<windowMs)return null;
  const durationMs=now-start,sorted=[...intervals].sort((a,b)=>a-b);
  const result={sampleFrames:intervals.length+1,sampleDurationMs:durationMs,fps:intervals.length*1000/durationMs,p95FrameMs:sorted[Math.ceil(sorted.length*.95)-1],...peak};
  reset();start=previous=now;return result;
 }};
}
// A static position buffer plus uniforms replaces CPU rewrites and per-frame
// particle buffer uploads. This is a WebGL vertex shader, not a WebGPU claim.
export function createGpuParticleField(T,{positions,speeds,color=0xffffff,size=.12,opacity=.75,bottom=0,span=19,drift=.55,additive=false}={}){
 if(!(positions instanceof Float32Array)||!(speeds instanceof Float32Array)||positions.length!==speeds.length*3||speeds.length===0||!Number.isFinite(span)||span<=0)throw new TypeError('Valid particle buffers required');
 const phase=new Float32Array(speeds.length);for(let i=0;i<phase.length;i++)phase[i]=i;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('aSpeed',new T.BufferAttribute(speeds,1));g.setAttribute('aPhase',new T.BufferAttribute(phase,1));g.computeBoundingBox();
 g.boundingBox.min.y=bottom;g.boundingBox.max.y=bottom+span;g.boundingBox.min.x-=Math.abs(drift);g.boundingBox.max.x+=Math.abs(drift);g.boundingBox.min.z-=Math.abs(drift);g.boundingBox.max.z+=Math.abs(drift);
 g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,uniforms:{uTime:{value:0},uColor:{value:new T.Color(color)},uSize:{value:size},uOpacity:{value:opacity},uBottom:{value:bottom},uSpan:{value:span},uDrift:{value:drift},uHeight:{value:720}},vertexShader:`
 attribute float aSpeed,aPhase;
 uniform float uTime,uSize,uBottom,uSpan,uDrift,uHeight;
 void main(){vec3 p=position;
 p.x+=sin(uTime*.23+aPhase)*uDrift;p.z+=cos(uTime*.18+aPhase)*uDrift*.73;
 p.y=uBottom+mod(position.y-uBottom+uTime*aSpeed,uSpan);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(uSize*uHeight*.5*projectionMatrix[1][1]/max(.1,-mv.z),1.,48.);}
 `,fragmentShader:`
 uniform vec3 uColor;uniform float uOpacity;
 void main(){float r=length(gl_PointCoord-vec2(.5));float alpha=1.-smoothstep(.28,.5,r);if(alpha<=0.)discard;gl_FragColor=vec4(uColor,alpha*uOpacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const points=new T.Points(g,m),bufferSize=new T.Vector2();points.onBeforeRender=(renderer)=>{renderer.getDrawingBufferSize(bufferSize);m.uniforms.uHeight.value=bufferSize.y;};
 points.userData.particleBackend='GPU_VERTEX_SHADER';
 return {points,update:t=>{m.uniforms.uTime.value=t;}};
}
// Spatial batches preserve stable per-instance matrices and allow Three's frustum
// culling to omit offscreen cells. Distant decorative batches are optional LOD.
export function createSpatialInstanceBatches(T,root,geometry,material,transforms,name,{cellSize=36,threshold=128,detailDistance=null}={}){
 if(!transforms.length){geometry.dispose();return [];}
 const bins=new Map();for(const t of transforms){const key=transforms.length<threshold?'whole':Math.floor(t.p[0]/cellSize)+':'+Math.floor(t.p[2]/cellSize);let b=bins.get(key);if(!b)bins.set(key,b=[]);b.push(t);}
 const batches=[],dummy=new T.Object3D();
 for(const batch of bins.values()){
  const mesh=new T.InstancedMesh(geometry,material,batch.length);
  batch.forEach((t,i)=>{dummy.position.set(...t.p);dummy.rotation.set(...(t.r||[0,0,0]));dummy.scale.set(...(t.s||[1,1,1]));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name=batches.length?name+'-cell-'+batches.length:name;mesh.castShadow=detailDistance===null;mesh.receiveShadow=true;
  mesh.userData.detailDistance=detailDistance;root.add(mesh);batches.push(mesh);
 }return batches;
}
export function applyDistanceDetail(batches,cameraPosition){
 for(const mesh of batches){const limit=mesh.userData.detailDistance;if(limit===null||!mesh.boundingSphere)continue;const center=mesh.boundingSphere.center;const distance=Math.max(0,center.distanceTo(cameraPosition)-mesh.boundingSphere.radius);mesh.visible=distance<=(mesh.visible?limit+8:limit);}
}
