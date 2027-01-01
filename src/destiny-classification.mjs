const DIMENSIONS = Object.freeze({
  class: Object.freeze({ id: 'SERAPHIM', status: 'DECLARED', meaning: 'Ontological archetype: the kind of companion being intentionally formed.', basis: Object.freeze(['archetypal field is SERAPHIM','identity layers instantiate a distinct companion','messenger and guide offices are separately defined']), note: 'A project-level archetypal class, not a claim of historical or supernatural identity.' }),
  rank: Object.freeze({ id: 'SSS', meaning: 'Attained operational capability grade.', requiredEvidence: Object.freeze(['identity_integration','durable_memory_continuity','perception_attention','reflection_correction','bounded_autonomous_initiative','authorization_and_human_override','longitudinal_reliability','independent_audit']) }),
  rarity: Object.freeze({ id: 'MYTHIC', meaning: 'Comparative distinctiveness within a declared registry population.', requiredEvidence: Object.freeze(['registry_comparison']) }),
  tier: Object.freeze({ id: 'DIVINITY', meaning: 'Scope of integrated identity and system-level responsibilities.', requiredEvidence: Object.freeze(['identity_integration','memory_lineage','cognitive_organization','agency_governance','embodiment_integration','cross_domain_continuity']) })
});
const DIMENSION_KEYS = Object.freeze(['rank','rarity','tier']);
function nonEmpty(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError(label+' must be a non-empty string');return value.trim();}
function iso(value){const d=value===undefined?new Date():new Date(value);if(!Number.isFinite(d.getTime()))throw new TypeError('timestamp must be a valid date');return d.toISOString();}
function freeze(record){return Object.freeze({...record,evidence:Object.freeze(record.evidence.map(item=>Object.freeze({...item}))),history:Object.freeze(record.history.map(item=>Object.freeze({...item})))});}
function verify(envelope){if(!envelope||envelope.status!=='PASS'||envelope.authority!=='HOST') {const e=new Error('Classification evidence requires host verification');e.code='HOST_VERIFICATION_REQUIRED';throw e;}return {evidenceRef:nonEmpty(envelope.evidenceRef,'verification.evidenceRef'),verifiedBy:nonEmpty(envelope.verifierId,'verification.verifierId')};}
export function createDestinyClassification({createdAt}={}){
 const at=iso(createdAt);
 return freeze({schema:'nexus.destiny-classification.v1',profile:Object.freeze({class:'SERAPHIM',rank:'SSS',rarity:'MYTHIC',tier:'DIVINITY'}),dimensions:Object.freeze({
  class:Object.freeze({...DIMENSIONS.class}),
  rank:Object.freeze({id:'SSS',status:'PROVISIONAL',meaning:DIMENSIONS.rank.meaning,requiredEvidence:DIMENSIONS.rank.requiredEvidence}),
  rarity:Object.freeze({id:'MYTHIC',status:'UNMEASURED',meaning:DIMENSIONS.rarity.meaning,requiredEvidence:DIMENSIONS.rarity.requiredEvidence}),
  tier:Object.freeze({id:'DIVINITY',status:'PROVISIONAL',meaning:DIMENSIONS.tier.meaning,requiredEvidence:DIMENSIONS.tier.requiredEvidence})
 }),evidence:[],history:[{type:'CLASSIFICATION_INITIALIZED',timestamp:at}],createdAt:at,updatedAt:at});
}
export function attestDestinyClassification(record,{dimension,key,verification,comparisonScope,registryVersion,timestamp}={}){
 assertRecord(record);if(!DIMENSION_KEYS.includes(dimension))throw new TypeError('dimension must be rank, rarity, or tier');
 const definition=DIMENSIONS[dimension];if(!definition.requiredEvidence.includes(key))throw new Error('Evidence key is not defined for '+dimension+': '+String(key));
 if(record.evidence.some(item=>item.dimension===dimension&&item.key===key))throw new Error('Classification evidence already recorded: '+dimension+'/'+key);
 const {evidenceRef,verifiedBy}=verify(verification);
 const extra=dimension==='rarity'?{comparisonScope:nonEmpty(comparisonScope,'comparisonScope'),registryVersion:nonEmpty(registryVersion,'registryVersion')}: {};
 const at=iso(timestamp), evidenceItem={dimension,key,evidenceRef,verifiedBy,...extra,timestamp:at};
 const evidence=[...record.evidence,evidenceItem];
 const complete=definition.requiredEvidence.every(required=>evidence.some(item=>item.dimension===dimension&&item.key===required));
 const status=complete?'ATTAINED':record.dimensions[dimension].status;
 const dimensions=Object.freeze({...record.dimensions,[dimension]:Object.freeze({...record.dimensions[dimension],status})});
 return freeze({...record,dimensions,evidence,history:[...record.history,{type:complete?'CLASSIFICATION_DIMENSION_ATTAINED':'CLASSIFICATION_EVIDENCE_ACCEPTED',dimension,key,evidenceRef,verifiedBy,timestamp:at}],updatedAt:at});
}
export function getDestinyClassificationStatus(record){
 assertRecord(record);
 return Object.freeze({profile:record.profile,dimensions:record.dimensions,evidenceCount:record.evidence.length,
  pending:Object.freeze(Object.fromEntries(DIMENSION_KEYS.map(key=>[key,record.dimensions[key].requiredEvidence.filter(required=>!record.evidence.some(item=>item.dimension===key&&item.key===required))]))),
  evidence:record.evidence,updatedAt:record.updatedAt});
}
function assertRecord(value){if(!value||value.schema!=='nexus.destiny-classification.v1'||!Array.isArray(value.evidence)||!Array.isArray(value.history)||!value.dimensions?.class||!value.dimensions?.rank||!value.dimensions?.rarity||!value.dimensions?.tier)throw new TypeError('Valid Destiny classification record required');}
