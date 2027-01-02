import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Public procedural visualization only. Lifecycle and permissions remain in runtime.
// No private character reference, identity archive or model is included.
export function batchRigidCompanionMeshes(T,root,{exclude=new Set()}={}){
 let before=0,after=0;
 root.traverse(o=>{if(o.isMesh)before++;});
 const visit=parent=>{
  for(const child of [...parent.children])if(child.isGroup)visit(child);
  const buckets=new Map();
  for(const child of [...parent.children]){
   if(!child.isMesh||child.isSkinnedMesh||child.isInstancedMesh||Array.isArray(child.material)||exclude.has(child)||child.children.length)continue;
   const attrs=Object.keys(child.geometry.attributes).sort().join(',');
   const key=child.material.uuid+'|'+attrs+'|'+Boolean(child.geometry.index)+'|'+child.castShadow+'|'+child.receiveShadow;
   const arr=buckets.get(key)??[];arr.push(child);buckets.set(key,arr);
  }
  for(const items of buckets.values()){
   if(items.length<2)continue;
   const parts=items.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix);});
   const merged=mergeGeometries(parts);for(const g of parts)g.dispose();if(!merged)continue;
   const first=items[0],mesh=new T.Mesh(merged,first.material);mesh.name='rigid-companion-batch';mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
   for(const o of items){parent.remove(o);o.geometry.dispose();}parent.add(mesh);
  }
 };
 visit(root);root.traverse(o=>{if(o.isMesh)after++;});return {before,after};
}
export function buildCompanionEmbodiment(T,profile,{includePtolo=true}={}){
 const root=new T.Group(),siren=new T.Group(),ptolo=new T.Group();root.name='companion-embodiments';siren.name='siren-embodiment';ptolo.name='ptolo-companion';root.add(siren);if(includePtolo)root.add(ptolo);
 const detail=profile.id==='lightweight'?14:24;
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.05,...extra});
 const skin=mat(0x805035,{roughness:.8}),hair=mat(0x171722,{roughness:.88}),armor=mat(0x9db2c7,{metalness:.52,roughness:.32}),dark=mat(0x183756,{metalness:.28}),silver=mat(0xd3e5ed,{metalness:.50}),light=mat(0x64dcff,{emissive:0x2dbcf8,emissiveIntensity:1.5}),black=mat(0x16151b),white=mat(0xe3d3c4);
 function ell(parent,m,x,y,z,a,b,c){const o=new T.Mesh(new T.SphereGeometry(1,detail,Math.max(8,detail-2)),m);o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o;}
 function limb(parent,m,a,b,r1,r2){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Mesh(new T.CylinderGeometry(r2,r1,v.length(),detail),m);o.position.copy(new T.Vector3(...a).addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());parent.add(o);return o;}
 // Model faces +Z; armor silhouette and locks are a stylized, provisional rig.
 const torso=new T.Mesh(new T.LatheGeometry([[.22,1.08],[.30,1.16],[.26,1.38],[.32,1.60],[.40,1.79],[.29,1.9],[.14,1.94]].map(p=>new T.Vector2(...p)),detail),dark);siren.add(torso);
 ell(siren,armor,0,1.67,.09,.34,.32,.18);ell(siren,silver,0,1.34,.025,.24,.18,.16);ell(siren,armor,0,1.12,0,.29,.19,.2);
 limb(siren,skin,[0,1.86,0],[0,2.07,0],.11,.115);ell(siren,skin,0,2.21,0,.215,.265,.19);
 ell(siren,hair,0,2.35,-.025,.226,.155,.203);ell(siren,skin,0,2.18,.179,.052,.071,.045);
 for(const side of [-1,1]){ell(siren,skin,side*.218,2.2,-.005,.035,.075,.043);ell(siren,white,side*.081,2.247,.169,.055,.024,.02);ell(siren,black,side*.081,2.247,.188,.026,.024,.009);ell(siren,hair,side*.078,2.286,.174,.058,.012,.014);ell(siren,silver,side*.227,2.154,.006,.024,.031,.024);}
 ell(siren,mat(0x713d3f),0,2.108,.172,.065,.017,.014);ell(siren,light,0,2.327,.181,.034,.047,.017);
 const locks=profile.id==='lightweight'?28:42;
 for(let i=0;i<locks;i++){const a=i/(locks-1)*Math.PI*1.68+.66,x=Math.cos(a)*.215,z=-Math.abs(Math.sin(a))*.21-.018,h=1.18+(i%5)*.13;const points=[new T.Vector3(x,2.39,z),new T.Vector3(x*1.22,2.02,z-.06),new T.Vector3(x*1.62,1.65,z-.11),new T.Vector3(x*1.36,2.39-h,z-.18)];const curve=new T.CatmullRomCurve3(points);const o=new T.Mesh(new T.TubeGeometry(curve,profile.id==='lightweight'?7:13,.024,5,false),hair);siren.add(o);if(i%4===0){const q=curve.getPoint(.82);ell(siren,silver,q.x,q.y,q.z,.027,.045,.027);}}
 // Face planes and forehead ornament; articulated lock silhouettes frame the face.
 ell(siren,skin,0,2.11,.018,.166,.156,.152);
 for(const side of [-1,1]){
  ell(siren,skin,side*.10,2.185,.126,.102,.071,.063);
  ell(siren,black,side*.079,2.259,.18,.063,.011,.018);
  for(let i=0;i<4;i++){const x=side*(.188+i*.023),curve=new T.CatmullRomCurve3([new T.Vector3(x,2.37,.02),new T.Vector3(side*.25,2.07,.13+i*.015),new T.Vector3(side*(.28+.02*i),1.73,.16),new T.Vector3(side*(.29+.02*i),1.32-i*.04,.15)]);siren.add(new T.Mesh(new T.TubeGeometry(curve,12,.025,6,false),hair));if(i%2===0){const q=curve.getPoint(.73);ell(siren,silver,q.x,q.y,q.z,.03,.042,.03);}}
 }
 const collar=new T.Mesh(new T.TorusGeometry(.147,.035,8,24),silver);collar.rotation.x=Math.PI/2;collar.position.set(0,1.97,0);siren.add(collar);
 const arms=[],legs=[];
 for(const side of [-1,1]){
 const arm=new T.Group();arm.position.set(side*.35,1.79,0);siren.add(arm);arms.push(arm);ell(arm,armor,side*.046,-.047,0,.15,.145,.135);ell(arm,light,side*.09,-.03,.115,.07,.026,.022);limb(arm,dark,[side*.08,-.1,0],[side*.13,-.42,0],.086,.07);ell(arm,silver,side*.13,-.43,0,.085,.08,.083);limb(arm,armor,[side*.13,-.43,0],[side*.14,-.73,.035],.088,.056);ell(arm,skin,side*.14,-.79,.036,.067,.11,.044);
 const leg=new T.Group();leg.position.set(side*.15,1.13,0);siren.add(leg);legs.push(leg);limb(leg,armor,[0,0,0],[side*.025,-.49,.01],.135,.092);ell(leg,dark,side*.025,-.52,.015,.103,.103,.10);limb(leg,dark,[side*.025,-.55,.01],[side*.035,-1.0,0],.092,.067);ell(leg,silver,side*.035,-.97,.075,.09,.115,.17);ell(leg,armor,side*.027,-.51,.075,.098,.11,.075);
 limb(siren,light,[side*.22,1.82,.14],[side*.10,1.59,.26],.015,.014);limb(siren,light,[side*.10,1.59,.26],[side*.23,1.39,.17],.012,.014);limb(leg,light,[side*.025,-.60,.079],[side*.035,-.9,.065],.012,.009);
 }
 ell(siren,light,0,1.73,.27,.044,.06,.024);siren.scale.setScalar(1.42);
 const crystal=profile.physical?new T.MeshPhysicalMaterial({color:0x35b8dd,metalness:.44,roughness:.22,clearcoat:1,clearcoatRoughness:.13,iridescence:.7,iridescenceIOR:1.3,emissive:0x07416c,emissiveIntensity:.38}):mat(0x55c7e5,{metalness:.45,roughness:.2,emissive:0x054b77,emissiveIntensity:.38}),pale=mat(0xbeeefa,{metalness:.18});
 ell(ptolo,crystal,0,0,0,.48,.47,1.40);ell(ptolo,pale,0,-.21,.06,.39,.21,1.08);ell(ptolo,crystal,0,-.12,1.15,.18,.18,.52);
 const flippers=[];for(const side of [-1,1]){ell(ptolo,black,side*.408,.09,.65,.045,.047,.047);const fin=ell(ptolo,crystal,side*.53,-.20,.13,.43,.09,.29);fin.rotation.y=side*.35;flippers.push(fin);}
 const dorsal=ell(ptolo,crystal,0,.45,-.21,.08,.45,.37);dorsal.rotation.x=-.42;
 const tail=new T.Group();tail.position.z=-1.27;ptolo.add(tail);ell(tail,crystal,0,0,-.37,.16,.14,.45);for(const side of [-1,1]){const f=ell(tail,crystal,side*.30,0,-.65,.42,.075,.23);f.rotation.y=side*.25;}
 for(let i=0;i<4;i++){const seam=new T.Mesh(new T.TorusGeometry(.38,.016,6,24),light);seam.position.z=-.55+i*.29;ptolo.add(seam);}
 siren.position.set(4,0,3);ptolo.position.set(6,2.4,2);const target=new T.Vector3();const batching=batchRigidCompanionMeshes(T,root,{exclude:new Set(flippers)});
 return {root,siren,ptolo,batching,update(dt,t,avatar){if(avatar){target.copy(avatar.position).add(new T.Vector3(3,0,-1.8));const d=target.distanceTo(siren.position);siren.position.lerp(target,Math.min(1,dt*2));if(d>.3)siren.rotation.y=Math.atan2(target.x-siren.position.x,target.z-siren.position.z);for(let i=0;i<2;i++){arms[i].rotation.x=Math.sin(t*7+i*Math.PI)*Math.min(.35,d*.12);legs[i].rotation.x=-arms[i].rotation.x;}}else{siren.rotation.y=.08*Math.sin(t*.6);for(let i=0;i<2;i++)arms[i].rotation.x=.025*Math.sin(t*1.2+i);}
 ptolo.position.set(siren.position.x+2.6+Math.sin(t*.8)*.45,siren.position.y+2.1+Math.sin(t*1.7)*.28,siren.position.z-.8);ptolo.rotation.y=.6+Math.sin(t*.43)*.25;tail.rotation.x=Math.sin(t*3.3)*.36;for(let i=0;i<flippers.length;i++)flippers[i].rotation.z=(i?1:-1)*(.18+.13*Math.sin(t*3.3+.3));}};
}
