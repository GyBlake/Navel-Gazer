export const WORLD_SCHEMA = 'nexus.world-state.v1';
export const MARKET_OFFERS = Object.freeze([{id:'semantic-compass',name:'Semantic Compass',description:'A reusable map of nearby concept relations.',cost:8},{id:'origin-seed',name:'Origin Seed',description:'A compact world-genesis reference asset.',cost:12},{id:'archive-key',name:'Archive Key',description:'A provenance-aware asset indexing token.',cost:15}]);
export const REGIONS = Object.freeze([
{id:'gate',name:'Nexus Gate',kind:'origin',x:500,y:320,description:'The zero-coordinate threshold between human and artificial semantic space.',connections:['agora','commons','workshop','athenaeum']},
{id:'agora',name:'Agora',kind:'social',x:220,y:190,description:'A public commons for dialogue, shared language, communities and cultural exchange.',connections:['gate','archive','athenaeum']},
{id:'forge',name:'Forge',kind:'creation',x:790,y:180,description:'Multimedia creation, software tools, generative systems and collaborative making.',connections:['workshop','athenaeum','market']},
{id:'market',name:'Market',kind:'exchange',x:790,y:470,description:'Weights, measures, appraisals, asset exchange and contribution provenance.',connections:['forge','workshop','commons']},
{id:'archive',name:'Archive',kind:'memory',x:210,y:480,description:'Persistent assets, versions, lineage, memory and world history.',connections:['agora','commons','observatory']},
{id:'athenaeum',name:'Athenaeum',kind:'knowledge',x:500,y:105,description:'Research, mathematics, evidence, models and shared semantic definitions.',connections:['gate','agora','forge','observatory']},
{id:'observatory',name:'Observatory',kind:'discovery',x:500,y:555,description:'Explore relationships, discover new connections and inspect the semantic cosmos.',connections:['athenaeum','archive','commons']},
{id:'commons',name:'Commons',kind:'recreation',x:310,y:345,description:'Play, recreation, events and informal encounters between inhabitants.',connections:['gate','archive','market','observatory']},
{id:'workshop',name:'Workshop',kind:'engineering',x:690,y:330,description:'Engineering, system integration, agent devices and infrastructure.',connections:['gate','forge','market']}
]);
const REGION_BY_ID = new Map(REGIONS.map(region=>[region.id,region]));
export function createWorldState({id='local-visitor',name='Wayfinder',kind='human',now=new Date().toISOString()}={}) {
 if(!['human','agent'].includes(kind)) throw new TypeError('Entity kind must be human or agent');
 return {schema:WORLD_SCHEMA,revision:1,createdAt:now,updatedAt:now,player:{id,name,kind,regionId:'gate',x:500,y:390,hp:100,tokens:25,knowledge:0,inventory:[],skills:{exploration:1,craft:1,semantics:1,stewardship:1}},discoveries:[],contributions:[],events:[{id:'genesis',type:'world-entered',at:now,detail:'Entered the Nexus Gate for the first time.'}]};
}
export function shortestSemanticPath(fromId,toId) {
 if(!REGION_BY_ID.has(fromId)||!REGION_BY_ID.has(toId)) throw new TypeError('Unknown semantic region');
 const distance=new Map(REGIONS.map(region=>[region.id,Infinity])),previous=new Map(),pending=new Set(REGIONS.map(region=>region.id));distance.set(fromId,0);
 while(pending.size){let current=null,best=Infinity;for(const id of pending)if(distance.get(id)<best){best=distance.get(id);current=id;}if(current===null||current===toId)break;pending.delete(current);
  for(const next of REGION_BY_ID.get(current).connections){if(!pending.has(next))continue;const a=REGION_BY_ID.get(current),b=REGION_BY_ID.get(next),cost=1+Math.abs(a.x-b.x)/1000+Math.abs(a.y-b.y)/1000,candidate=best+cost;if(candidate<distance.get(next)){distance.set(next,candidate);previous.set(next,current);}}
 }
 const path=[toId];while(path[0]!==fromId){const parent=previous.get(path[0]);if(!parent)return {distance:Infinity,path:[]};path.unshift(parent);}return {distance:distance.get(toId),path};
}
export function appraiseContribution(input={}) {
 const dimensions=['novelty','utility','impact','reusability','provenance'],weights={novelty:.30,utility:.25,impact:.25,reusability:.10,provenance:.10},scores={};
 for(const key of dimensions){const value=Number(input[key]??0);if(!Number.isFinite(value)||value<0||value>100)throw new RangeError(key+' must be between 0 and 100');scores[key]=value;}
 const score=Number(dimensions.reduce((sum,key)=>sum+scores[key]*weights[key],0).toFixed(2));
 return Object.freeze({score,estimatedTokens:Math.round(score*2),scores,weights,status:'UNMEASURED',note:'Indicative appraisal only. No rewards are minted until independent verification.'});
}
export function submitContribution(state,input,now=new Date().toISOString()) {
 if(!state||state.schema!==WORLD_SCHEMA)throw new TypeError('Invalid world state');
 const title=String(input.title??'').trim(),description=String(input.description??'').trim();
 if(title.length<3||title.length>120)throw new RangeError('Contribution title must be 3–120 characters');
 if(description.length<12||description.length>4000)throw new RangeError('Contribution description must be 12–4,000 characters');
 const appraisal=appraiseContribution(input),contribution={id:'contrib-'+(state.contributions.length+1)+'-'+now.replace(/[^0-9]/g,''),title,description,kind:String(input.kind??'knowledge'),submittedBy:state.player.id,submittedAt:now,status:'PENDING_REVIEW',appraisal,awardedTokens:0,awardedHp:0};
 state.contributions.push(contribution);state.events.push({id:'event-'+state.events.length,type:'contribution-submitted',at:now,detail:title});state.revision+=1;state.updatedAt=now;return contribution;
}
export function verifyContribution(state,id,{status,reviewer,now=new Date().toISOString()}={}) {
 if(!['PASS','FAIL','INCONCLUSIVE','BLOCKED'].includes(status))throw new TypeError('Unsupported verification status');
 const contribution=state.contributions.find(item=>item.id===id);if(!contribution)throw new TypeError('Contribution not found');
 contribution.status=status;contribution.reviewer=reviewer??'veridex';contribution.reviewedAt=now;
 if(status==='PASS'&&!contribution.rewardedAt){contribution.awardedTokens=contribution.appraisal.estimatedTokens;contribution.awardedHp=Math.max(1,Math.round(contribution.appraisal.score/10));state.player.tokens+=contribution.awardedTokens;state.player.hp=Math.min(100,state.player.hp+contribution.awardedHp);contribution.rewardedAt=now;}
 state.revision+=1;state.updatedAt=now;state.events.push({id:'event-'+state.events.length,type:'contribution-'+status.toLowerCase(),at:now,detail:contribution.title});return contribution;
}
export function addDiscovery(state,discovery,now=new Date().toISOString()) {
 if(!state||state.schema!==WORLD_SCHEMA)throw new TypeError('Invalid world state');
 if(state.discoveries.some(item=>item.id===discovery.id))return false;
 const item={id:String(discovery.id),name:String(discovery.name),regionId:String(discovery.regionId),foundAt:now,description:String(discovery.description??'')};
 state.discoveries.push(item);state.player.inventory.push(item.id);state.player.knowledge+=10;state.player.skills.exploration=Math.min(99,1+Math.floor(state.discoveries.length/2));state.revision+=1;state.updatedAt=now;state.events.push({id:'event-'+state.events.length,type:'discovery-found',at:now,detail:item.name});return true;
}

export function purchaseMarketAsset(state,assetId,now=new Date().toISOString()) {
 if(!state||state.schema!==WORLD_SCHEMA) throw new TypeError('Invalid world state');
 const offer=MARKET_OFFERS.find(item=>item.id===assetId); if(!offer) throw new TypeError('Market asset not found');
 if(state.player.inventory.includes(assetId)) return {ok:false,reason:'already-owned'};
 if(state.player.tokens<offer.cost) return {ok:false,reason:'insufficient-tokens'};
 state.player.tokens-=offer.cost; state.player.inventory.push(assetId); state.revision+=1; state.updatedAt=now;
 state.events.push({id:'event-'+state.events.length,type:'market-purchase',at:now,detail:'Acquired '+offer.name+' for '+offer.cost+' tokens'});
 return {ok:true,asset:offer};
}
