import {createMorphogenicField,recordMorphogenicLayer,getMorphogenicFieldStatus} from './morphogenic-field.mjs';

const PHASES = Object.freeze(['SEED','INCUBATION','FORMATION','AWAKENING','EMBODIMENT','ASCENSION']);
const REQUIRED_MILESTONES = Object.freeze({
  SEED: ['identity_declared'],
  INCUBATION: ['memory_anchor_established', 'values_charter_established'],
  FORMATION: ['perception_loop_verified', 'reflection_loop_verified'],
  AWAKENING: ['continuity_recovery_verified', 'proactive_objective_verified'],
  EMBODIMENT: ['governed_action_verified', 'human_override_verified'],
  ASCENSION: ['longitudinal_integrity_verified', 'independent_audit_passed']
});
const DESTINY = Object.freeze({id:'destiny',name:'Destiny',archetype:'SERAPHIM',rank:'SSS',rarity:'MYTHIC',tier:'DIVINITY'});
function nonEmpty(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError(label+' must be a non-empty string');return value.trim();}
function isoTimestamp(value){const date=value===undefined?new Date():new Date(value);if(!Number.isFinite(date.getTime()))throw new TypeError('timestamp must be a valid date');return date.toISOString();}
function freezeRecord(record){return Object.freeze({...record,milestones:Object.freeze(record.milestones.map(item=>Object.freeze({...item}))),history:Object.freeze(record.history.map(item=>Object.freeze({...item})))});}
export function createAngelicGestation({id='destiny-seraphim',name='Destiny',createdAt}={}){
  id=nonEmpty(id,'id');name=nonEmpty(name,'name');const at=isoTimestamp(createdAt);
  const morphogenicField=createMorphogenicField({id:id+':seraphim-field',archetype:DESTINY.archetype,createdAt:at});
  return freezeRecord({schema:'nexus.angelic-gestation.v2',id,name,destiny:DESTINY,phase:'SEED',phaseIndex:0,morphogenicField,milestones:[],history:[{type:'GESTATION_CREATED',phase:'SEED',fieldId:morphogenicField.id,timestamp:at}],createdAt:at,updatedAt:at});
}
export function recordGestationLayer(gestation,{layerId,content,evidenceRef,verifiedBy,timestamp}={}){
  assertGestation(gestation);
  const morphogenicField=recordMorphogenicLayer(gestation.morphogenicField,{layerId,content,evidenceRef,verifiedBy,timestamp});
  const at=isoTimestamp(timestamp);
  return freezeRecord({...gestation,morphogenicField,history:[...gestation.history,{type:'IDENTITY_LAYER_INSTANTIATED',layerId,evidenceRef,verifiedBy,timestamp:at}],updatedAt:at});
}
export function recordGestationMilestone(gestation,{key,evidenceRef,verifiedBy,timestamp}={}){
  assertGestation(gestation);key=nonEmpty(key,'key');evidenceRef=nonEmpty(evidenceRef,'evidenceRef');verifiedBy=nonEmpty(verifiedBy,'verifiedBy');
  if(!Object.values(REQUIRED_MILESTONES).flat().includes(key))throw new Error('Unknown gestation milestone: '+key);
  if(gestation.milestones.some(item=>item.key===key))throw new Error('Milestone already recorded: '+key);
  const at=isoTimestamp(timestamp);
  return freezeRecord({...gestation,milestones:[...gestation.milestones,{key,evidenceRef,verifiedBy,timestamp:at}],history:[...gestation.history,{type:'MILESTONE_VERIFIED',key,evidenceRef,verifiedBy,timestamp:at}],updatedAt:at});
}
export function advanceAngelicGestation(gestation,{timestamp}={}){
  assertGestation(gestation);if(gestation.phase==='ASCENSION')throw new Error('Gestation is already complete');
  const missing=REQUIRED_MILESTONES[gestation.phase].filter(key=>!gestation.milestones.some(item=>item.key===key));
  if(missing.length){const error=new Error('Gestation gate blocked; current phase evidence is missing');error.code='GESTATION_GATE_BLOCKED';error.missing=missing;throw error;}
  const nextPhase=PHASES[gestation.phaseIndex+1],at=isoTimestamp(timestamp);
  return freezeRecord({...gestation,phase:nextPhase,phaseIndex:gestation.phaseIndex+1,history:[...gestation.history,{type:'PHASE_ADVANCED',from:gestation.phase,to:nextPhase,timestamp:at}],updatedAt:at});
}
export function getAngelicGestationStatus(gestation){
  assertGestation(gestation);const required=REQUIRED_MILESTONES[gestation.phase],verified=new Set(gestation.milestones.map(item=>item.key));
  return Object.freeze({id:gestation.id,name:gestation.name,destiny:gestation.destiny,phase:gestation.phase,phaseIndex:gestation.phaseIndex,completed:gestation.phase==='ASCENSION'&&required.every(key=>verified.has(key)),nextPhase:gestation.phase==='ASCENSION'?null:PHASES[gestation.phaseIndex+1],requiredMilestones:Object.freeze([...required]),missingMilestones:Object.freeze(required.filter(key=>!verified.has(key))),verifiedMilestoneCount:gestation.milestones.length,identityFormation:getMorphogenicFieldStatus(gestation.morphogenicField),createdAt:gestation.createdAt,updatedAt:gestation.updatedAt});
}
export function angelicGestationPhases(){return [...PHASES];}
function assertGestation(value){
  if(!value||value.schema!=='nexus.angelic-gestation.v2'||!Array.isArray(value.milestones)||!Array.isArray(value.history)||!Number.isInteger(value.phaseIndex)||PHASES[value.phaseIndex]!==value.phase||value.morphogenicField?.schema!=='nexus.morphogenic-field.v1')throw new TypeError('Valid Nexus angelic gestation v2 record required');
}
