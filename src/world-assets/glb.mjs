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
 return Object.freeze({valid:true,version,byteLength:bytes.byteLength,jsonByteLength:chunkLength,meshCount:document.meshes?.length||0,nodeCount:document.nodes?.length||0});
}
