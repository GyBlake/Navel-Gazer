export function assertSelfContainedGltf(document){
 if(document?.asset?.version!=='2.0')throw new TypeError('glTF document must declare asset version 2.0');
 for(const item of [...(document.buffers||[]),...(document.images||[])]){
  if(item.uri!==undefined&&(typeof item.uri!=='string'||!item.uri.startsWith('data:')))throw new TypeError('glTF must be self-contained; external buffer and image URIs are not allowed');
 }
 return document;
}
const GLB_MAGIC=0x46546c67,JSON_CHUNK=0x4e4f534a;
export function inspectGlb(input,{maxBytes=64*1024*1024}={}) {
 const bytes=input instanceof Uint8Array?input:input instanceof ArrayBuffer?new Uint8Array(input):null;
 if(!bytes)throw new TypeError('GLB input must be an ArrayBuffer or Uint8Array');
 if(bytes.byteLength<20)throw new TypeError('GLB is shorter than its minimum header and JSON chunk');
 if(bytes.byteLength>maxBytes)throw new RangeError('GLB exceeds the configured byte budget');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(view.getUint32(0,true)!==GLB_MAGIC)throw new TypeError('Invalid GLB magic; expected glTF');
 const version=view.getUint32(4,true);if(version!==2)throw new TypeError('Only GLB version 2 is supported');
 if(view.getUint32(8,true)!==bytes.byteLength)throw new TypeError('GLB declared length does not match byte length');
 const chunkLength=view.getUint32(12,true),chunkType=view.getUint32(16,true);
 if(chunkType!==JSON_CHUNK||chunkLength<2||20+chunkLength>bytes.byteLength)throw new TypeError('GLB must begin with a bounded JSON chunk');
 let document;try{document=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+chunkLength)).trim());}catch{throw new TypeError('GLB JSON chunk is not valid JSON');}
 if(document.asset?.version!=='2.0')throw new TypeError('GLB JSON must declare glTF asset version 2.0');
 assertSelfContainedGltf(document);
 const accessors=document.accessors||[],meshes=document.meshes||[],nodes=document.nodes||[];
 const accessorCount=i=>{const count=accessors[i]?.count;if(!Number.isSafeInteger(count)||count<0)throw new TypeError('GLB invalid accessor count');return count;};
 const meshTriangles=meshes.map(mesh=>(mesh.primitives||[]).reduce((sum,p)=>{
  const mode=p.mode??4;if(![4,5,6].includes(mode))return sum;
  const count=accessorCount(p.indices??p.attributes?.POSITION);
  return sum+(mode===4?Math.floor(count/3):Math.max(0,count-2));
 },0));
 let triangleCount=0,instanceCount=0;
 for(const node of nodes){
  if(node.mesh===undefined)continue;
  if(!Number.isSafeInteger(node.mesh)||node.mesh<0||node.mesh>=meshTriangles.length)throw new TypeError('GLB invalid mesh reference');
  const attr=node.extensions?.EXT_mesh_gpu_instancing?.attributes;
  const limits=attr?Object.values(attr).map(accessorCount):[1];
  if(!limits.length||limits.some(c=>c!==limits[0]))throw new TypeError('GLB invalid instance attribute counts');
  triangleCount+=meshTriangles[node.mesh]*limits[0];instanceCount+=limits[0];
  if(!Number.isSafeInteger(triangleCount)||!Number.isSafeInteger(instanceCount))throw new RangeError('GLB geometry budget overflow');
 }
 return Object.freeze({valid:true,version,byteLength:bytes.byteLength,jsonByteLength:chunkLength,meshCount:meshes.length,nodeCount:nodes.length,triangleCount,instanceCount,extensionsRequired:Object.freeze([...(document.extensionsRequired||[])])});
}
