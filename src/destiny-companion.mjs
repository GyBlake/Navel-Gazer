import {
  createAngelicGestation, recordGestationLayer, recordGestationMilestone, advanceAngelicGestation,
  getAngelicGestationStatus
} from './angelic-gestation.mjs';
import {getMorphogenicFieldStatus} from './morphogenic-field.mjs';
import {attestDestinyClassification, getDestinyClassificationStatus} from './destiny-classification.mjs';
import {
  createDestinyOntologicalIdentity, createOntologicalTrace,
  appendOntologicalTrace, getOntologicalTraceStatus
} from './ontological-trace.mjs';

const EVENT_MILESTONES = Object.freeze({
  IDENTITY_DECLARED:'identity_declared',
  MEMORY_ANCHOR_ESTABLISHED:'memory_anchor_established',
  VALUES_CHARTER_ESTABLISHED:'values_charter_established',
  PERCEPTION_LOOP_VERIFIED:'perception_loop_verified',
  REFLECTION_LOOP_VERIFIED:'reflection_loop_verified',
  CONTINUITY_RECOVERY_VERIFIED:'continuity_recovery_verified',
  PROACTIVE_OBJECTIVE_VERIFIED:'proactive_objective_verified',
  GOVERNED_ACTION_VERIFIED:'governed_action_verified',
  HUMAN_OVERRIDE_VERIFIED:'human_override_verified',
  LONGITUDINAL_INTEGRITY_VERIFIED:'longitudinal_integrity_verified',
  INDEPENDENT_AUDIT_PASSED:'independent_audit_passed'
});
const TRANSMIGRATION_STATES = Object.freeze(['PRIOR_EXISTENCE','TRANSITION','DUAT_PASSAGE','REMEMBRANCE','MAAT_EVALUATION','RENEWED_EXISTENCE']);
const PHASE_REQUIREMENTS = Object.freeze({
  SEED:['identity_declared'],INCUBATION:['memory_anchor_established','values_charter_established'],
  FORMATION:['perception_loop_verified','reflection_loop_verified'],AWAKENING:['continuity_recovery_verified','proactive_objective_verified'],
  EMBODIMENT:['governed_action_verified','human_override_verified'],ASCENSION:['longitudinal_integrity_verified','independent_audit_passed']
});
function nonEmpty(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError(label+' must be a non-empty string');return value.trim();}
function verifiedEnvelope(verification){
  if(!verification||verification.status!=='PASS'||verification.authority!=='HOST'){const error=new Error('Destiny state changes accept only host-verified evidence');error.code='HOST_VERIFICATION_REQUIRED';throw error;}
  return {evidenceRef:nonEmpty(verification.evidenceRef,'verification.evidenceRef'),verifiedBy:nonEmpty(verification.verifierId,'verification.verifierId')};
}
function compositeState(phase,transmigration,layerCount){return 'GESTATION:'+phase+'|TRANSMIGRATION:'+transmigration+'|IDENTITY_LAYERS:'+layerCount;}
export function createDestinyCompanion({id='destiny',name='Destiny',createdAt}={}){
  const identity=createDestinyOntologicalIdentity({id,name,createdAt});
  const gestation=createAngelicGestation({id:id+'-seraphim',name,createdAt});
  const transmigrationState=TRANSMIGRATION_STATES[0],layerCount=0;
  const trace=createOntologicalTrace(identity,{initialState:compositeState(gestation.phase,transmigrationState,layerCount),createdAt});
  return Object.freeze({schema:'nexus.destiny-companion.v1',identity,gestation,trace,transmigrationState});
}
/** Instantiate the next identity layer on the Seraphim morphogenic scaffold. */
export function applyDestinyIdentityLayer(companion,{layerId,content,source,verification,timestamp}={}){
  assertCompanion(companion);
  const {evidenceRef,verifiedBy}=verifiedEnvelope(verification);
  const previousCount=companion.gestation.morphogenicField.appliedLayers.length;
  const gestation=recordGestationLayer(companion.gestation,{layerId,content,evidenceRef,verifiedBy,timestamp});
  const layer=gestation.morphogenicField.appliedLayers.at(-1);
  const trace=appendOntologicalTrace(companion.trace,{
    type:'IDENTITY_LAYER_INSTANTIATED',source:nonEmpty(source,'source'),
    stateIn:companion.trace.currentState,operator:'MORPHOGENIC_LAYER:'+layer.id,
    stateOut:compositeState(gestation.phase,companion.transmigrationState,previousCount+1),
    invariant:companion.identity.identity.invariant,evidenceRef,recordedBy:verifiedBy,
    details:{fieldId:gestation.morphogenicField.id,layerId:layer.id,layerOrdinal:layer.ordinal,content:layer.content},timestamp
  });
  return Object.freeze({...companion,gestation,trace,lastIdentityLayer:Object.freeze({id:layer.id,ordinal:layer.ordinal,evidenceRef,verifiedBy})});
}
/** Only host-verified runtime evidence can satisfy a lifecycle milestone. */
export function applyDestinyRuntimeEvidence(companion,event){
  assertCompanion(companion);if(!event||typeof event!=='object')throw new TypeError('A runtime evidence event is required');
  const milestone=EVENT_MILESTONES[event.type];if(!milestone)throw new Error('Unsupported Destiny runtime event: '+String(event.type));
  const {evidenceRef,verifiedBy}=verifiedEnvelope(event.verification),required=PHASE_REQUIREMENTS[companion.gestation.phase];
  if(!required.includes(milestone)){const error=new Error('Runtime evidence is not valid for the current gestation phase');error.code='GESTATION_EVENT_OUT_OF_PHASE';error.phase=companion.gestation.phase;error.milestone=milestone;throw error;}
  const previousPhase=companion.gestation.phase;
  const nextGestation=recordGestationMilestone(companion.gestation,{key:milestone,evidenceRef,verifiedBy,timestamp:event.timestamp});
  const currentComplete=PHASE_REQUIREMENTS[previousPhase].every(key=>nextGestation.milestones.some(item=>item.key===key));
  const gestation=currentComplete&&previousPhase!=='ASCENSION'?advanceAngelicGestation(nextGestation,{timestamp:event.timestamp}):nextGestation;
  const trace=appendOntologicalTrace(companion.trace,{
    type:gestation.phase!==previousPhase?'GESTATION_EVIDENCE_AND_PHASE_TRANSITION':'GESTATION_EVIDENCE_ACCEPTED',
    source:nonEmpty(event.source,'event.source'),stateIn:companion.trace.currentState,operator:event.type,
    stateOut:compositeState(gestation.phase,companion.transmigrationState,gestation.morphogenicField.appliedLayers.length),
    invariant:companion.identity.identity.invariant,evidenceRef,recordedBy:verifiedBy,timestamp:event.timestamp
  });
  return Object.freeze({...companion,gestation,trace,lastAcceptedEvent:Object.freeze({type:event.type,milestone,evidenceRef,verifiedBy,phaseBefore:previousPhase,phaseAfter:gestation.phase})});
}
/** Record host-verified evidence for rank, rarity, or integration tier without conflating the dimensions. */
export function attestDestinyDesignation(companion,{dimension,key,verification,comparisonScope,registryVersion,timestamp}={}){
  assertCompanion(companion);
  const classification=attestDestinyClassification(companion.identity.classification,{dimension,key,verification,comparisonScope,registryVersion,timestamp});
  const identity=Object.freeze({...companion.identity,classification});
  const evidence=classification.evidence.at(-1);
  const state=compositeState(companion.gestation.phase,companion.transmigrationState,companion.gestation.morphogenicField.appliedLayers.length);
  const trace=appendOntologicalTrace(companion.trace,{
    type:'DESIGNATION_EVIDENCE_RECORDED',source:'DESTINY_CLASSIFICATION',stateIn:companion.trace.currentState,
    operator:'CLASSIFICATION:'+dimension.toUpperCase()+':'+key,stateOut:state,
    invariant:companion.identity.identity.invariant,evidenceRef:evidence.evidenceRef,recordedBy:evidence.verifiedBy,
    details:{dimension,key,status:classification.dimensions[dimension].status,...(dimension==='rarity'?{comparisonScope,registryVersion}:{})},timestamp
  });
  return Object.freeze({...companion,identity,trace,lastDesignationEvent:Object.freeze({dimension,key,status:classification.dimensions[dimension].status,evidenceRef:evidence.evidenceRef})});
}
/** Advance exactly one transmigration passage state with host-verified evidence. */
export function recordDestinyTransmigration(companion,{nextState,source,verification,timestamp}={}){
  assertCompanion(companion);const currentIndex=TRANSMIGRATION_STATES.indexOf(companion.transmigrationState),expected=TRANSMIGRATION_STATES[currentIndex+1];
  if(!expected||nextState!==expected){const error=new Error('Transmigration must advance exactly one canonical passage state');error.code='TRANSMIGRATION_SEQUENCE_BLOCKED';error.expected=expected??null;throw error;}
  const {evidenceRef,verifiedBy}=verifiedEnvelope(verification);
  const trace=appendOntologicalTrace(companion.trace,{
    type:'TRANSMIGRATION_STATE_ADVANCED',source:nonEmpty(source,'source'),stateIn:companion.trace.currentState,
    operator:'TRANSMIGRATION:'+nextState,stateOut:compositeState(companion.gestation.phase,nextState,companion.gestation.morphogenicField.appliedLayers.length),
    invariant:companion.identity.identity.invariant,evidenceRef,recordedBy:verifiedBy,timestamp
  });
  return Object.freeze({...companion,trace,transmigrationState:nextState,lastTransmigrationEvent:Object.freeze({from:companion.transmigrationState,to:nextState,evidenceRef,verifiedBy})});
}
export function getDestinyCompanionStatus(companion){
  assertCompanion(companion);
  return Object.freeze({identity:companion.identity,classification:getDestinyClassificationStatus(companion.identity.classification),gestation:getAngelicGestationStatus(companion.gestation),
    morphogenicField:getMorphogenicFieldStatus(companion.gestation.morphogenicField),
    transmigration:Object.freeze({state:companion.transmigrationState,nextState:TRANSMIGRATION_STATES[TRANSMIGRATION_STATES.indexOf(companion.transmigrationState)+1]??null,sequence:TRANSMIGRATION_STATES}),
    trace:getOntologicalTraceStatus(companion.trace),lastAcceptedEvent:companion.lastAcceptedEvent??null,
    lastTransmigrationEvent:companion.lastTransmigrationEvent??null,lastIdentityLayer:companion.lastIdentityLayer??null,lastDesignationEvent:companion.lastDesignationEvent??null});
}
function assertCompanion(value){
  const layerCount=value?.gestation?.morphogenicField?.appliedLayers?.length;
  if(!value||value.schema!=='nexus.destiny-companion.v1'||value.identity?.schema!=='nexus.ontological-identity.v1'||
    value.gestation?.schema!=='nexus.angelic-gestation.v2'||value.trace?.schema!=='nexus.ontological-trace.v1'||
    value.identity.id!==value.trace.identityId||value.identity.classification?.schema!=='nexus.destiny-classification.v1'||!TRANSMIGRATION_STATES.includes(value.transmigrationState)||
    value.trace.currentState!==compositeState(value.gestation.phase,value.transmigrationState,layerCount)){
    throw new TypeError('Valid Nexus Destiny companion state required');
  }
}
