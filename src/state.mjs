import { isEvidence } from './evidence.mjs';

export const STATE_STAGES = Object.freeze([
  'OBSERVED',
  'PARSED',
  'NORMALIZED',
  'VALIDATED',
  'DERIVED',
  'UNKNOWN',
  'BLOCKED',
  'INCONCLUSIVE'
]);

const next = Object.freeze({
  OBSERVED: ['PARSED', 'UNKNOWN', 'BLOCKED', 'INCONCLUSIVE'],
  PARSED: ['NORMALIZED', 'UNKNOWN', 'BLOCKED', 'INCONCLUSIVE'],
  NORMALIZED: ['VALIDATED', 'DERIVED', 'UNKNOWN', 'BLOCKED', 'INCONCLUSIVE'],
  VALIDATED: ['DERIVED'],
  DERIVED: [],
  UNKNOWN: [],
  BLOCKED: [],
  INCONCLUSIVE: []
});

export function canAdvanceState(from, to) {
  return Boolean(next[from]?.includes(to));
}

export function createState(stage = 'OBSERVED', evidence = undefined) {
  if (!STATE_STAGES.includes(stage)) throw new Error(`Unknown state stage: ${stage}`);
  if (evidence !== undefined && !isEvidence(evidence)) {
    throw new TypeError('State evidence must be a valid Nexus evidence record');
  }
  return Object.freeze({ stage, evidence });
}

export function advanceState(state, to, evidence) {
  if (!state || typeof state !== 'object') throw new TypeError('State required');
  if (!canAdvanceState(state.stage, to)) {
    throw new Error(`Invalid state transition: ${state.stage} -> ${to}`);
  }
  if (!isEvidence(evidence)) {
    throw new TypeError(`Valid Nexus evidence required for state transition: ${state.stage} -> ${to}`);
  }
  return createState(to, evidence);
}

export function sequence() {
  return [...STATE_STAGES];
}
