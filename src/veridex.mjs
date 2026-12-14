import { isEvidence } from './evidence.mjs';
import { canAdvanceState, STATE_STAGES } from './state.mjs';

export const VERIDEX_STATUS = Object.freeze({
  PASS: 'PASS',
  FAIL: 'FAIL',
  UNMEASURED: 'UNMEASURED',
  BLOCKED: 'BLOCKED',
  INCONCLUSIVE: 'INCONCLUSIVE'
});

const allowedStatuses = new Set(Object.values(VERIDEX_STATUS));

function validTimestamp(value) {
  const match = typeof value === 'string' && /^(\\d{4})-(\\d{2})-(\\d{2})T([01]\\d|2[0-3]):([0-5]\\d):([0-5]\\d)(?:\\.\\d+)?(?:Z|[+-](?:0\\d|1[0-4]):[0-5]\\d)$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth;
}

export function verifyEvidence(evidence) {
  const valid = isEvidence(evidence);
  return Object.freeze({
    id: 'evidence-envelope',
    status: valid ? VERIDEX_STATUS.PASS : VERIDEX_STATUS.FAIL,
    detail: valid
      ? 'Evidence envelope has a source, valid observation timestamp, method, and data.'
      : 'Evidence envelope is missing required fields or contains invalid metadata.'
  });
}

export function verifyTransition(state, to, evidence) {
  if (!state || !STATE_STAGES.includes(state.stage)) {
    return Object.freeze({ id: 'state-transition', status: VERIDEX_STATUS.FAIL, detail: 'State is missing or has an unknown stage.' });
  }
  if (!canAdvanceState(state.stage, to)) {
    return Object.freeze({ id: 'state-transition', status: VERIDEX_STATUS.BLOCKED, detail: `Transition ${state.stage} → ${String(to)} is not permitted.` });
  }
  if (!isEvidence(evidence)) {
    return Object.freeze({ id: 'state-transition', status: VERIDEX_STATUS.FAIL, detail: 'A valid typed evidence envelope is required.' });
  }
  return Object.freeze({ id: 'state-transition', status: VERIDEX_STATUS.PASS, detail: `Transition ${state.stage} → ${to} is permitted and evidence-backed.` });
}

export function createVerificationReceipt({ subject, checks, observedAt = new Date().toISOString() } = {}) {
  if (typeof subject !== 'string' || !subject.trim()) throw new TypeError('subject must be non-empty');
  if (!validTimestamp(observedAt)) throw new TypeError('observedAt must be a valid ISO-8601 timestamp');
  if (!Array.isArray(checks) || checks.length === 0) throw new TypeError('at least one verification check is required');
  const ids = new Set();
  const normalized = checks.map(check => {
    if (!check || typeof check.id !== 'string' || !check.id.trim()) throw new TypeError('each check requires an id');
    if (ids.has(check.id)) throw new TypeError('verification check ids must be unique');
    if (!allowedStatuses.has(check.status)) throw new TypeError('each check requires a recognized Veridex status');
    if (typeof check.detail !== 'string' || !check.detail.trim()) throw new TypeError('each check requires a detail');
    ids.add(check.id);
    return Object.freeze({ id: check.id, status: check.status, detail: check.detail });
  });
  const precedence = [VERIDEX_STATUS.FAIL, VERIDEX_STATUS.BLOCKED, VERIDEX_STATUS.INCONCLUSIVE, VERIDEX_STATUS.UNMEASURED];
  const status = precedence.find(candidate => normalized.some(check => check.status === candidate)) ?? VERIDEX_STATUS.PASS;
  return Object.freeze({
    schema: 'veridex.receipt.v1',
    subject: subject.trim(),
    observedAt,
    status,
    checks: Object.freeze(normalized)
  });
}
