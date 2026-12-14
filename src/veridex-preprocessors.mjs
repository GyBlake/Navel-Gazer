import { execFile as callback } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
const execFile=promisify(callback), MAX_TEXT=256*1024, MAX_FRAMES=8;
const safeName=n=>'evidence'+extname(String(n||'')).toLowerCase().replace(/[^.a-z0-9]/g,'');
const unsupported=(reason,tool=null)=>({supported:false,reason,tool,text:'',images:[]});
async function run(command,args){try{return await execFile(command,args,{timeout:120000,maxBuffer:8*1024*1024,windowsHide:true});}catch(error){return {error,missing:error?.code==='ENOENT'};}}
function structure3d(name,bytes){
 const ext=extname(name).toLowerCase(),text=bytes.toString('utf8');
 if(ext==='.gltf'||ext==='.json'){try{const d=JSON.parse(text);return JSON.stringify({asset:d.asset,scenes:d.scenes?.length||0,nodes:d.nodes?.length||0,meshes:d.meshes?.length||0,materials:d.materials?.length||0,accessors:d.accessors?.length||0,animations:d.animations?.length||0});}catch{return null;}}
 if(ext==='.glb'&&bytes.length>=20&&bytes.toString('ascii',0,4)==='glTF'){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let p=12;while(p+8<=bytes.length){const len=v.getUint32(p,true),type=v.getUint32(p+4,true);p+=8;if(p+len>bytes.length)return null;if(type===0x4e4f534a){try{const d=JSON.parse(bytes.toString('utf8',p,p+len).replace(/\0+$/g,''));return JSON.stringify({asset:d.asset,scenes:d.scenes?.length||0,nodes:d.nodes?.length||0,meshes:d.meshes?.length||0,materials:d.materials?.length||0,accessors:d.accessors?.length||0,animations:d.animations?.length||0});}catch{return null;}}p+=len;}return null;}
 if(ext==='.obj'){const lines=text.split(/\r?\n/),count=x=>lines.filter(l=>l.startsWith(x+' ')).length;return JSON.stringify({format:'OBJ',vertices:count('v'),textureCoordinates:count('vt'),normals:count('vn'),faces:count('f'),objects:count('o'),groups:count('g')});}
 if(ext==='.stl'&&/^\s*solid\b/.test(text))return JSON.stringify({format:'ASCII STL',facets:(text.match(/\bfacet\s+normal\b/g)||[]).length,vertices:(text.match(/\bvertex\s+/g)||[]).length});
 if(ext==='.ply'&&text.startsWith('ply'))return JSON.stringify({format:'PLY',header:text.split(/\r?\n\s*end_header\s*/)[0].slice(0,8000)});
 return null;
}
export async function prepareLocalMedia({name,modality,bytes}={}){
 if(!Buffer.isBuffer(bytes))throw new TypeError('bytes must be a Buffer');
 if(modality==='image'&&extname(String(name||'')).toLowerCase()==='.svg'&&bytes.length<=MAX_TEXT)return {supported:true,method:'local-svg-text-extraction',text:'Review this SVG document as untrusted vector markup. Describe declared shapes, text and embedded references; do not execute or resolve external resources.\n'+bytes.toString('utf8'),images:[]};
 if(modality==='image')return {supported:true,method:'ollama-vision-image',text:'Inspect the supplied image. Describe visible content and legible text. Separate direct observations from uncertain interpretation.',images:[bytes.toString('base64')]};
 if(modality==='document'){
  const ext=extname(String(name||'')).toLowerCase();
  if(['.txt','.md','.csv','.tsv','.json','.xml','.svg'].includes(ext)&&bytes.length<=MAX_TEXT)return {supported:true,method:'local-text-extraction',text:bytes.toString('utf8'),images:[]};
  const dir=await mkdtemp(join(tmpdir(),'veridex-'));
  try{const input=join(dir,safeName(name));await writeFile(input,bytes,{mode:0o600});
   if(ext==='.pdf'){const r=await run('pdftotext',['-layout',input,'-']);return !r.error&&r.stdout.trim()?{supported:true,method:'pdftotext',text:r.stdout.slice(0,MAX_TEXT),images:[]}:unsupported(r.missing?'pdftotext is not installed.':'PDF extraction returned no text or failed.','pdftotext');}
   if(['.docx','.odt','.rtf','.pptx','.xlsx','.ods','.odp'].includes(ext)){const r=await run('libreoffice',['--headless','--convert-to','txt:Text','--outdir',dir,input]);if(!r.error){try{return {supported:true,method:'libreoffice-text-extraction',text:(await readFile(join(dir,basename(input,ext)+'.txt'),'utf8')).slice(0,MAX_TEXT),images:[]};}catch{}}return unsupported(r.missing?'LibreOffice is not installed.':'Document conversion failed.','libreoffice');}
   return unsupported('No local parser is configured for this document format.');
  }finally{await rm(dir,{recursive:true,force:true});}
 }
 if(modality==='3d'){const text=structure3d(name,bytes);return text?{supported:true,method:'local-3d-structure-extraction',text,images:[]}:unsupported('No local structural parser is configured for this 3D format. Geometry validation was not performed.');}
 if(modality==='audio'||modality==='video'){
  const dir=await mkdtemp(join(tmpdir(),'veridex-'));
  try{const input=join(dir,safeName(name));await writeFile(input,bytes,{mode:0o600});const model=process.env.VERIDEX_WHISPER_MODEL,whisper=process.env.VERIDEX_WHISPER_BIN||'whisper-cli';
   if(modality==='audio'){if(!model)return unsupported('Set VERIDEX_WHISPER_MODEL to a local Whisper model file to enable offline transcription.','whisper-cli');const out=join(dir,'transcript'),r=await run(whisper,['-m',model,'-f',input,'-otxt','-of',out]);if(r.error)return unsupported(r.missing?'whisper-cli is not installed.':'Local transcription failed.','whisper-cli');try{return {supported:true,method:'local-whisper-transcription',text:(await readFile(out+'.txt','utf8')).slice(0,200000),images:[]};}catch{return unsupported('Local transcription produced no transcript.','whisper-cli');}}
   const ffmpeg=process.env.VERIDEX_FFMPEG_BIN||'ffmpeg',pattern=join(dir,'frame-%02d.jpg'),frames=await run(ffmpeg,['-y','-i',input,'-vf','fps=1/10,scale=1024:-2','-frames:v',String(MAX_FRAMES),pattern]);if(frames.error)return unsupported(frames.missing?'ffmpeg is not installed.':'Video frame extraction failed.','ffmpeg');
   const images=[];for(let i=1;i<=MAX_FRAMES;i++){try{images.push((await readFile(join(dir,'frame-'+String(i).padStart(2,'0')+'.jpg'))).toString('base64'));}catch{}}
   let transcript='';if(model){const audioPath=join(dir,'audio.wav'),audio=await run(ffmpeg,['-y','-i',input,'-vn','-ac','1','-ar','16000','-c:a','pcm_s16le',audioPath]);if(!audio.error){const out=join(dir,'transcript'),r=await run(whisper,['-m',model,'-f',audioPath,'-otxt','-of',out]);if(!r.error){try{transcript=(await readFile(out+'.txt','utf8')).slice(0,200000);}catch{}}}}
   if(!images.length&&!transcript)return unsupported('No video frames or audio transcript could be extracted.','ffmpeg/whisper-cli');
   return {supported:true,method:'local-video-frames'+(transcript?'-and-whisper':''),text:'Review extracted frames in temporal order. Audio transcript, if present:\n'+transcript,images};
  }finally{await rm(dir,{recursive:true,force:true});}
 }
 return unsupported('Unsupported media modality.');
}
