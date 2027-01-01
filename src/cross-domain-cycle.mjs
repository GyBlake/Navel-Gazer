/** One bounded, local-first cross-domain pilot. No hosted provider or publication. */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, lstat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createAuthorizationPolicy, authorize } from './authorization.mjs';
import { createContinuousSupervisor, createSupervisorCheckpointStore } from './continuous-supervisor.mjs';
import { createEvidence } from './evidence.mjs';
import { createProvenance } from './provenance.mjs';
import { createEvent } from './event.mjs';
import { createVerificationReceipt } from './veridex.mjs';
import { createVeridexLocalServer } from './veridex-local-server.mjs';
import { createCinemaSwarmWorldSeed } from '../adapters/cinema-swarm/world-seed.mjs';
import { createWorldState, submitContribution } from '../app/world-runtime.mjs';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const actor='nexus.noosphere.pilot';
const expected=['objective.json','supervisor.json','world-seed.json','studio-import.json','storyboard.json','take-1.mp4','take-2.mp4','take-3.mp4','title-1.txt','title-2.txt','title-3.txt','body-1.txt','body-2.txt','body-3.txt','silence.wav','production.json','noosphere.mp4','audit.json','knowledge.json','contribution.json'];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const command=(cmd,args,cwd)=>execFileSync(cmd,args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024});
const json=(dir,name)=>readFile(join(dir,name),'utf8').then(JSON.parse);
const save=(dir,name,data)=>writeFile(join(dir,name),JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
async function hashFile(dir,name){
 const file=join(dir,name),stat=await lstat(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.size===0||stat.size>100*1024*1024)throw Error('Invalid artifact '+name);
 return digest(await readFile(file));
}
const check=(id,ok,detail)=>({id,status:ok?'PASS':'FAIL',detail});
const cards=[
 {title:'DOMAIN OF DOMAINS',body:'Independent domains.\nShared rules and identity.',prompt:'An original title card introducing a metadomain.'},
 {title:'CREATE / VERIFY',body:'Forge produces an artifact.\nVeridex inspects the evidence.',prompt:'A distinct frame explaining production and verification.'},
 {title:'RETURN TO SOURCE',body:'Verified knowledge returns.\nEvery contribution has a lineage.',prompt:'A closing frame describing the feedback loop.'}
];

export async function inspectCrossDomainCycle(directory){
 const dir=resolve(directory),seal=await json(dir,'seal.json');
 if(seal.schema!=='nexus.cross-domain-seal.v1'||Object.keys(seal.artifacts??{}).sort().join('|')!==[...expected].sort().join('|'))throw Error('Incomplete or unknown seal');
 for(const file of expected){if(await hashFile(dir,file)!==seal.artifacts[file])throw Error('Artifact digest mismatch: '+file);}
 const objective=await json(dir,'objective.json'),audit=await json(dir,'audit.json'),knowledge=await json(dir,'knowledge.json');
 if(audit.artifact.sha256!==seal.artifacts['noosphere.mp4']||audit.artifact.objectiveSha256!==seal.artifacts['objective.json']||audit.artifact.productionSha256!==seal.artifacts['production.json']||createVerificationReceipt(audit.receipt).status!=='PASS'||audit.receipt.status!=='PASS'||knowledge.evidence.data.outputSha256!==audit.artifact.sha256||knowledge.evidence.data.auditSha256!==seal.artifacts['audit.json']||knowledge.subject!==objective.id)throw Error('Broken evidence linkage');
 return {status:'TECHNICALLY_ACCEPTED',objectiveId:objective.id,output:join(dir,'noosphere.mp4'),sha256:audit.artifact.sha256,receipt:audit.receipt.status,releaseApproval:'PENDING_HUMAN_REVIEW',marketValue:'UNMEASURED',artifacts:expected.length};
}

export async function runCrossDomainCycle({cinemaRepo,outputDir,authorized=false}={}){
 if(authorized!==true)throw Error('Explicit local execution approval required');
 if(typeof cinemaRepo!=='string'||!cinemaRepo||typeof outputDir!=='string'||!outputDir)throw TypeError('Trusted checkout and new output path required');
 const cinema=resolve(cinemaRepo),dir=resolve(outputDir);
 if(dir===cinema||dir.startsWith(cinema+'/')||dir===root||dir.startsWith(root+'/'))throw Error('Run location must be outside the source checkouts');
 const cinemaRevision=command('git',['rev-parse','HEAD'],cinema).trim();
 if(!/^[0-9a-f]{40}$/.test(cinemaRevision)||command('git',['status','--porcelain','--untracked-files=no'],cinema).trim())throw Error('Use a clean, explicitly trusted CinemaSwarm checkout');
 // Import only its known canonical entry point; no provider or shell execution from a model.
 const {buildNexusSeedImport}=await import(pathToFileURL(join(cinema,'studio-ui/src/nexus-seed-import.js')).href);
 await mkdir(dir,{mode:0o700}); // exclusive: no overwrite or partial-run replay
 const now=new Date().toISOString(),objective={schema:'nexus.production-objective.v1',id:'noosphere-pilot',title:'Nexus: Domain of Domains',domain:'forge',createdAt:now,
  requirements:{durationMs:12000,width:720,height:1280,shotCount:3,silent:true,localOnly:true},
  source:{kind:'operator-selected-original-explainer',cinemaRevision},releaseApproval:'PENDING_HUMAN_REVIEW'};
 const policy=createAuthorizationPolicy({rules:['propose','produce','verify','return'].map(action=>({subject:actor,resource:objective.id,action,effect:'ALLOW'}))});
 const permit=action=>{if(authorize(policy,{subject:actor,resource:objective.id,action})!=='ALLOW')throw Error('Host denied '+action);};
 await save(dir,'objective.json',objective);
 const supervisor=await createContinuousSupervisor({agentId:actor,store:createSupervisorCheckpointStore(join(dir,'supervisor.json')),authorize:async()=>{permit('propose');return true;},hydrate:async()=>({objective,objectiveSha256:await hashFile(dir,'objective.json')}),propose:async({context})=>({objectiveId:context.objective.id,objectiveSha256:context.objectiveSha256,route:['Nexus','CinemaSwarm','Veridex','Nexus'],operation:'local-silent-explainer'})});
 await supervisor.enqueue({sourceId:'operator',eventId:'produce-noosphere-pilot',objectiveId:objective.id,expiresAt:Date.now()+60000});
 if((await supervisor.runNext()).status!=='PROPOSED')throw Error('No authorized proposal');
 permit('produce');
 const seed=createCinemaSwarmWorldSeed({worldId:'nexus-world:noosphere-pilot',world:{name:'Noosphere pilot',domainId:'forge',description:'Original non-canon educational demonstration of interoperable domains.'},scenes:cards.map((c,i)=>({id:'card-'+(i+1),name:c.title,description:c.prompt,location:'forge'})),metadata:{purpose:'local-cycle-demonstration',objectiveId:objective.id,objectiveSha256:await hashFile(dir,'objective.json')},provenance:{source:'Nexus local objective',createdAt:now}});
 await save(dir,'world-seed.json',seed);
 const imported=buildNexusSeedImport(seed,[],now);
 if(imported.records.panels.length!==3||!buildNexusSeedImport(seed,imported.records.worlds,now).alreadyImported)throw Error('CinemaSwarm import or dedup failed');
 await save(dir,'studio-import.json',imported);
 const panels=imported.records.panels;
 const storyboard={episode_id:imported.records.episodes[0].id,duration_ms:12000,shots:panels.map((panel,i)=>({id:panel.id,start_ms:i*4000,duration_ms:4000,prompt:panel.beat,title:cards[i].title,body:cards[i].body,dialogue_required:false}))};
 await save(dir,'storyboard.json',storyboard);
 command('python3',[join(root,'adapters/cinema-swarm/render-noosphere.py'),cinema,dir],dir);
 permit('verify');
 const output=join(dir,'noosphere.mp4'),sha256=await hashFile(dir,'noosphere.mp4'),prod=await json(dir,'production.json');
 const probe=JSON.parse(command('ffprobe',['-v','error','-show_streams','-show_format','-of','json',output],dir));
 const video=probe.streams.find(s=>s.codec_type==='video');
 const sampled=Array.from({length:3},(_,i)=>command('ffmpeg',['-v','error','-ss',String(i*4+2),'-i',output,'-frames:v','1','-f','hash','-hash','sha256','-'],dir).trim());
 const silentTest=spawnSync('ffmpeg',['-hide_banner','-i',output,'-af','volumedetect','-vn','-f','null','-'],{cwd:dir,encoding:'utf8',timeout:60000});
 const peak=Number(silentTest.stderr?.match(/max_volume: (-?[0-9.]+) dB/)?.[1]);
 const takesVerified=await Promise.all(storyboard.shots.map(async(s,i)=>prod.takeHashes[s.id]===await hashFile(dir,'take-'+(i+1)+'.mp4')));
 const checks=[
  check('source-import',panels.length===objective.requirements.shotCount,'Canonical CinemaSwarm importer retained all three scoped scenes; repeated import no-op.'),
  check('source-takes',takesVerified.every(Boolean),'Independently recomputed and compared every CinemaSwarm take hash.'),
  check('artifact-digest',sha256===prod.sha256,'SHA-256 independently recomputed: '+sha256),
  check('duration',Math.abs(Number(probe.format.duration)-12)<0.15,'FFprobe duration: '+probe.format.duration+' seconds; target 12.'),
  check('dimensions',video?.width===720&&video?.height===1280,'FFprobe dimensions: '+video?.width+'×'+video?.height+'.'),
  check('distinct-scenes',sampled.every(s=>/^SHA256=[0-9a-f]{64}$/i.test(s))&&new Set(sampled).size===3,'Decoded frame digest measured at center of each shot: '+sampled.join('; ')),
  check('silent-audio',silentTest.status===0&&Number.isFinite(peak)&&peak<=-85,'Measured maximum volume: '+peak+' dB; silent-only target.'),
  check('local-scope',prod.approvalScope==='LOCAL_TECHNICAL_TAKES_ONLY'&&prod.releaseApproval==='NOT_REQUESTED','Only technical take acceptance; never creator or distribution approval.')
 ];
 const receipt=createVerificationReceipt({subject:objective.title+' · technical audit',checks});
 // Exercise the shipping HTTP receipt handler, not merely a local mock.
 const veridex=createVeridexLocalServer({port:0,analyzer:{provider:'disabled'}});
 let inspected;
 try{
  const address=await veridex.listen();
  const res=await fetch('http://127.0.0.1:'+address.port+'/api/veridex',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({operation:'inspect-receipt',input:receipt}),signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error('Veridex HTTP inspection rejected');
  inspected=await res.json();
 }finally{await veridex.close();}
 if(!inspected.statusMatches||inspected.receipt.status!=='PASS')throw Error('Technical audit did not pass; do not return as accepted');
 const audit={schema:'nexus.bound-technical-audit.v1',artifact:{path:'noosphere.mp4',sha256,objectiveSha256:await hashFile(dir,'objective.json'),productionSha256:await hashFile(dir,'production.json')},receipt:inspected.receipt,limits:['Technical checks only, not semantic truth or aesthetic approval.','No public release or payment.','Unsigned local artifact binding, not identity attestation.']};
 await save(dir,'audit.json',audit);
 permit('return');
 const evidence=createEvidence({source:'Veridex local HTTP and independent ffprobe/hash checks',method:'cross-domain-technical-audit',data:{outputSha256:sha256,objectiveSha256:audit.artifact.objectiveSha256,auditSha256:await hashFile(dir,'audit.json'),durationSeconds:Number(probe.format.duration),acceptedTechnicalArtifacts:1,marketValue:'UNMEASURED',currencyEarned:0,releaseApproval:'PENDING_HUMAN_REVIEW'}});
 const parent=createProvenance({source:'Nexus objective',method:'authorized-local-proposal',evidence:createEvidence({source:'objective.json',method:'sha256',data:{sha256:audit.artifact.objectiveSha256}})});
 const produced=createProvenance({source:'CinemaSwarm production_engine.assemble',method:'local-silent-render',parent,evidence:createEvidence({source:'production.json',method:'sha256',data:{sha256:audit.artifact.productionSha256,cinemaRevision}})});
 const event=createEvent({id:'return-'+sha256,type:'technical-deliverable-returned',source:'Veridex',subject:objective.id,payload:{domain:'archive',output:'noosphere.mp4',status:'TECHNICALLY_ACCEPTED'},evidence,provenance:createProvenance({source:'Veridex',method:'technical-audit',evidence,parent:produced})});
 await save(dir,'knowledge.json',event);
 const world=createWorldState({id:actor,name:'Noosphere pilot',kind:'agent'});
 const contribution=submitContribution(world,{title:objective.title,description:'Technical audit passed; media and evidence returned to Nexus for human review. Commercial value and creative acceptance remain unmeasured.',kind:'media'});
 await save(dir,'contribution.json',{schema:'nexus.production-contribution.v1',contribution,world,technicalEvidence:event.id,marketValue:'UNMEASURED',currencyEarned:0,releaseApproval:'PENDING_HUMAN_REVIEW'});
 const artifacts={};for(const name of expected)artifacts[name]=await hashFile(dir,name);
 await save(dir,'seal.json',{schema:'nexus.cross-domain-seal.v1',artifacts,notice:'Content hashes detect changes against this local seal. No signature or external timestamp.'});
 return inspectCrossDomainCycle(dir);
}
