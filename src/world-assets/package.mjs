import {inspectGlb} from './glb.mjs';

const HEX=/^[a-f0-9]{64}$/i;
const bytesOf=value=>value instanceof Uint8Array?value:value instanceof ArrayBuffer?new Uint8Array(value):null;
function safeDependencyUri(uri){
 if(typeof uri!=='string'||!uri.trim())throw new TypeError('glTF dependency URI must be a non-empty string');
 if(uri.startsWith('data:'))return false;
 let decoded;try{decoded=decodeURIComponent(uri);}catch{throw new TypeError('glTF dependency URI has invalid percent encoding');}
 if(decoded.startsWith('/')||decoded.includes('\\\\')||/^[a-z][a-z0-9+.-]*:/i.test(decoded)||decoded.includes('?')||decoded.includes('#'))throw new TypeError('glTF dependency URI must be package-relative');
 const segments=decoded.split('/');
 if(segments.some(part=>!part||part==='.'||part==='..'))throw new TypeError('glTF dependency URI contains an unsafe path segment');
 return true;
}
async function digestHex(bytes,digest){
 if(digest)return String(await digest(bytes)).toLowerCase();
 if(!globalThis.crypto?.subtle)throw new Error('SHA-256 implementation required; provide digest(bytes)');
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
function dependenciesOf(document){
 const refs=[...(document.buffers||[]),...(document.images||[])].map(x=>x.uri).filter(x=>typeof x==='string');
 return [...new Set(refs.filter(safeDependencyUri))].sort();
}

/**
 * Verify an asset's bytes and every external glTF dependency before scene loading.
 * readBytes(uri) resolves package-relative URIs; digest(bytes) returns a SHA-256 hex string.
 */
export async function verifyAssetPackage(asset,{readBytes,digest,maxBytes=128*1024*1024}={}){
 if(!asset||typeof asset!=='object')throw new TypeError('asset record is required');
 if(typeof readBytes!=='function')throw new TypeError('readBytes(uri) adapter is required');
 if(asset.format!=='glb'&&asset.format!=='gltf')throw new TypeError('asset format must be glb or gltf');
 if(!HEX.test(asset.sha256||''))throw new TypeError('asset must declare a SHA-256 digest');
 const main=bytesOf(await readBytes(asset.uri));
 if(!main)throw new TypeError('asset reader must return ArrayBuffer or Uint8Array');
 if(main.byteLength>maxBytes)throw new RangeError('asset exceeds configured byte budget');
 const actual=await digestHex(main,digest);
 if(actual!==asset.sha256.toLowerCase())throw new Error('SHA-256 mismatch for asset '+asset.id);
 let document=null;
 if(asset.format==='glb')inspectGlb(main,{maxBytes});
 else if(asset.format==='gltf'){
  try{document=JSON.parse(new TextDecoder().decode(main));}catch{throw new TypeError('glTF document is not valid JSON');}
  if(document.asset?.version!=='2.0')throw new TypeError('glTF document must declare asset version 2.0');
 }else throw new TypeError('asset format must be glb or gltf');
 const expected=document?dependenciesOf(document):[];
 const declared=new Map((asset.dependencies||[]).map(dep=>[dep?.uri,dep]));
 if(declared.size!==(asset.dependencies||[]).length)throw new TypeError('asset dependency records contain duplicate URIs');
 for(const uri of expected){
  const dep=declared.get(uri);
  if(!dep||!HEX.test(dep.sha256||''))throw new Error('Missing SHA-256 provenance for glTF dependency '+uri);
  const content=bytesOf(await readBytes(uri));
  if(!content)throw new TypeError('dependency reader must return ArrayBuffer or Uint8Array for '+uri);
  if(content.byteLength>maxBytes)throw new RangeError('dependency exceeds configured byte budget: '+uri);
  if((await digestHex(content,digest))!==dep.sha256.toLowerCase())throw new Error('SHA-256 mismatch for glTF dependency '+uri);
 }
 if(declared.size!==expected.length)throw new Error('asset declares dependencies not referenced by its glTF document');
 return Object.freeze({valid:true,assetId:asset.id,format:asset.format,byteLength:main.byteLength,dependencyCount:expected.length,sha256:actual});
}
