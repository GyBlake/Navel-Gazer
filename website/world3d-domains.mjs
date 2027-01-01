// Authored semantic landmarks for every Nexus domain outside Shamayim Harbor.
export const DOMAIN_LANDMARKS=Object.freeze({
  agora:{name:'Agora of Voices',subtitle:'Forum · exchange · civic memory',kind:'forum'},
  forge:{name:'The Living Forge',subtitle:'Creation · transformation · generative craft',kind:'forge'},
  market:{name:'Hall of Weights and Measures',subtitle:'Value · appraisal · exchange',kind:'market'},
  archive:{name:'The Continuity Archive',subtitle:'Memory · provenance · lineage',kind:'archive'},
  athenaeum:{name:'The Athenaeum',subtitle:'Inquiry · mathematics · evidence',kind:'athenaeum'},
  observatory:{name:'The Celestial Observatory',subtitle:'Discovery · relation · orientation',kind:'observatory'},
  workshop:{name:'The Integration Workshop',subtitle:'Engineering · assembly · infrastructure',kind:'workshop'}
});
const palette={agora:0xd8b47a,forge:0xef8b55,market:0x86c6cf,archive:0x9c9ed7,athenaeum:0x9bc6e6,observatory:0x9d8bd8,workshop:0xd2a16e};
export function buildDomainLandmark(root,T,id,material,sprite){
 const spec=DOMAIN_LANDMARKS[id];if(!spec)return null;
 const group=new T.Group();group.name='nexus-domain-'+id;root.add(group);
 const stone=material(0x263b35,{roughness:.82}),accent=material(palette[id],{roughness:.34,metalness:.48,emissive:palette[id],emissiveIntensity:.22}),dark=material(0x101d1a,{roughness:.5,metalness:.35});
 const add=(geo,mat,x,y,z,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;};
 const ring=(radius,tube,y,mat)=>add(new T.TorusGeometry(radius,tube,12,64),mat,0,y,0,Math.PI/2);
 // Shared civic plinth, concentric wayfinding rings and a domain-specific central instrument.
 add(new T.CylinderGeometry(10.5,11.2,.55,64),stone,0,-.08,0);
 ring(8.4,.055,.23,accent);ring(6.8,.035,.24,dark);
 if(id==='agora'){
  add(new T.CylinderGeometry(5.2,5.6,1.1,48),stone,0,.55,0);
  for(let i=0;i<18;i++){const a=i*Math.PI/9,x=Math.cos(a)*7.1,z=Math.sin(a)*7.1;add(new T.BoxGeometry(2.2,.7,1.15),accent,x,.7,z,0,-a,0);}
  add(new T.CylinderGeometry(1.2,1.5,3.6,12),accent,0,2.8,0);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;add(new T.CylinderGeometry(.08,.08,4.6,8),stone,Math.cos(a)*9.5,2.3,Math.sin(a)*9.5);}
 }else if(id==='forge'){
  add(new T.CylinderGeometry(2.8,3.4,2.4,8),dark,0,1.2,0);
  add(new T.TorusGeometry(2.2,.22,12,48),accent,0,2.7,0);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;add(new T.BoxGeometry(.55,5.5,.55),stone,Math.cos(a)*5,2.75,Math.sin(a)*5);}
  add(new T.ConeGeometry(1.4,3.2,8),accent,0,5.2,0);
 }else if(id==='market'){
  add(new T.CylinderGeometry(1.8,2.1,5.2,12),stone,0,2.6,0);
  add(new T.BoxGeometry(12,.28,.42),accent,0,5.4,0);
  for(const x of [-4.1,4.1]){add(new T.CylinderGeometry(.08,.08,2.8,8),accent,x,3.9,0);add(new T.CylinderGeometry(1.45,1.45,.12,32),dark,x,2.35,0);}
  add(new T.TorusGeometry(2.1,.11,10,40),accent,0,6.3,0);
 }else if(id==='archive'){
  for(let i=0;i<3;i++){const z=-2.4+i*2.4;add(new T.BoxGeometry(8,6,.7),stone,0,3,z);for(let j=0;j<5;j++)add(new T.BoxGeometry(.16,4.7,.22),accent,-3.2+j*1.6,3,z+.4);}
  add(new T.BoxGeometry(1.2,8,1.2),accent,0,4,3.2);
  add(new T.TorusGeometry(2.2,.14,12,48),accent,0,8.8,3.2);
 }else if(id==='athenaeum'){
  add(new T.CylinderGeometry(4.8,5.2,1,48),stone,0,.55,0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;add(new T.CylinderGeometry(.22,.32,6.5,10),accent,Math.cos(a)*6.7,3.25,Math.sin(a)*6.7);}
  add(new T.ConeGeometry(3.2,3.4,12),stone,0,8.2,0);
  ring(4.2,.12,5.1,accent);
 }else if(id==='observatory'){
  add(new T.SphereGeometry(2.3,24,16),dark,0,5,0);
  for(const [r,y,rx,rz] of [[4.1,5,Math.PI/2,.2],[3.4,5.4,.5,0],[2.8,4.8,1.1,.8]])add(new T.TorusGeometry(r,.13,10,64),accent,0,y,0,rx,0,rz);
  add(new T.CylinderGeometry(.18,.18,9,12),stone,0,4.5,0);
 }else if(id==='workshop'){
  add(new T.BoxGeometry(7,4.5,7),stone,0,2.25,0);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;add(new T.CylinderGeometry(.35,.35,5,12),accent,Math.cos(a)*5,2.5,Math.sin(a)*5);}
  add(new T.TorusGeometry(3.2,.22,12,48),accent,0,5.4,0);
  add(new T.BoxGeometry(9,.25,1),dark,0,6.8,0);
 }
 const title=sprite(spec.name);title.position.set(0,11,0);title.scale.set(12,3,1);group.add(title);
 const sub=sprite(spec.subtitle,'#c6d8c9');sub.position.set(0,9.1,0);sub.scale.set(10,1.6,1);group.add(sub);
 group.userData={domainId:id,landmark:spec.name};return group;
}
