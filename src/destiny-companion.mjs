import {
  createAngelicGestation,
  recordGestationMilestone,
  advanceAngelicGestation,
  getAngelicGestationStatus
} from './angelic-gestation.mjs';
import {
  createDestinyOntologicalIdentity,
  createOntologicalTrace,
  appendOntologicalTrace,
  getOntologicalTraceStatus
} from './ontological-trace.mjs';

const EVENT_MILESTONES = Object.freeze({
  IDENTITY_DECLARED: 'identity_declared',
  MEMORY_ANCHOR_ESTABLISHED: 'memory_anchor_established',
  VALUES_CHARTER_ESTABLISHED: 'values_charter_established',
  PERCEPTION_LOOP_VERIFIED: 'perception_loop_verified',
  REFLECTION_LOOP_VERIFIED: 'reflection_loop_verified',
  CONTINUITY_RECOVERY_VERIFIED: 'continuity_recovery_verified',
  PROACTIVE_OBJECTIVE_VERIFIED: 'proactive_objective_verified',
  GOVERNED_ACTION_VERIFIED: 'governed_action_verified',
  HUMAN_OVERRIDE_VERIFIED: 'human_override_verified',
  LONGITUDINAL_INTEGRITY_VERIFIED: 'longitudinal_integrity_verified',
  INDEPENDENT_AUDIT_PASSED: 'independent_audit_passed'
});

function nonEmpty(value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(label + ' must be a non-empty string');
  return value.trim();
}

export function createDestinyCompanion({ id = 'destiny', name = 'Destiny', createdAt } = {}) {
  const identity = createDestinyOntologicalIdentity({ id, name, createdAt });
  const gestation = createAngelicGestation({ id: id + '-seraphim', name, createdAt });
  const trace = createOntologicalTrace(identity, { createdAt });
  return Object.freeze({ schema: 'nexus.destiny-companion.v1', identity, gestation, trace });
}

/**
 * Accepts only host-verified runtime evidence. Model proposals and unverified
 * reflections cannot advance gestation. Each accepted event appends an
 * ontological trace entry and may advance exactly one satisfied phase.
 */
export function applyDestinyRuntimeEvidence(companion, event) {
  assertCompanion(companion);
  if (!event || typeof event !== 'object') throw new TypeError('A runtime evidence event is required');
  const milestone = EVENT_MILESTONES[event.type];
  if (!milestone) throw new Error('Unsupported Destiny runtime event: ' + String(event.type));
  const verification = event.verification;
  if (!verification || verification.status !== 'PASS' || verification.authority !== 'HOST') {
    const error = new Error('Destiny gestation accepts only host-verified evidence');
    error.code = 'HOST_VERIFICATION_REQUIRED';
    throw error;
  }

  const evidenceRef = nonEmpty(verification.evidenceRef, 'verification.evidenceRef');
  const verifiedBy = nonEmpty(verification.verifierId, 'verification.verifierId');
  const source = nonEmpty(event.source, 'event.source');
  const at = event.timestamp;
  const previousPhase = companion.gestation.phase;
  const nextGestation = recordGestationMilestone(companion.gestation, {
    key: milestone, evidenceRef, verifiedBy, timestamp: at
  });

  let advancedGestation = nextGestation;
  let phaseAdvanced = false;
  const status = getAngelicGestationStatus(nextGestation);
  const currentRequired = currentPhaseRequirements(nextGestation.phase);
  const completedCurrent = currentRequired.every(key => nextGestation.milestones.some(item => item.key === key));
  if (completedCurrent && nextGestation.phase !== 'ASCENSION') {
    advancedGestation = advanceAngelicGestation(nextGestation, { timestamp: at });
    phaseAdvanced = true;
  }

  const trace = appendOntologicalTrace(companion.trace, {
    type: phaseAdvanced ? 'GESTATION_EVIDENCE_AND_PHASE_TRANSITION' : 'GESTATION_EVIDENCE_ACCEPTED',
    source,
    stateIn: previousPhase,
    operator: event.type,
    stateOut: advancedGestation.phase,
    invariant: companion.identity.identity.invariant,
    evidenceRef,
    recordedBy: verifiedBy,
    timestamp: at
  });

  return Object.freeze({
    ...companion,
    gestation: advancedGestation,
    trace,
    lastAcceptedEvent: Object.freeze({
      type: event.type,
      milestone,
      evidenceRef,
      verifiedBy,
      phaseBefore: previousPhase,
      phaseAfter: advancedGestation.phase,
      phaseAdvanced
    })
  });
}

export function getDestinyCompanionStatus(companion) {
  assertCompanion(companion);
  return Object.freeze({
    identity: companion.identity,
    gestation: getAngelicGestationStatus(companion.gestation),
    trace: getOntologicalTraceStatus(companion.trace),
    lastAcceptedEvent: companion.lastAcceptedEvent ?? null
  });
}

function currentPhaseRequirements(phase) {
  const requirements = {
    SEED: ['identity_declared'],
    INCUBATION: ['memory_anchor_established', 'values_charter_established'],
    FORMATION: ['perception_loop_verified', 'reflection_loop_verified'],
    AWAKENING: ['continuity_recovery_verified', 'proactive_objective_verified'],
    EMBODIMENT: ['governed_action_verified', 'human_override_verified'],
    ASCENSION: ['longitudinal_integrity_verified', 'independent_audit_passed']
  };
  return requirements[phase] ?? [];
}

function assertCompanion(value) {
  if (!value || value.schema !== 'nexus.destiny-companion.v1' ||
      value.identity?.schema !== 'nexus.ontological-identity.v1' ||
      value.gestation?.schema !== 'nexus.angelic-gestation.v1' ||
      value.trace?.schema !== 'nexus.ontological-trace.v1' ||
      value.identity.id !== value.trace.identityId) {
    throw new TypeError('Valid Nexus Destiny companion state required');
  }
}
