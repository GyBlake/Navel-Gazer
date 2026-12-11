const SCALARS = Object.freeze([
  'emotionalActivation', 'romanticAttraction', 'sexualArousal',
  'stress', 'fatigue', 'relaxation', 'ambientWarmth'
]);
const CONSENT = Object.freeze(['NOT_ASKED', 'GRANTED', 'DECLINED', 'WITHDRAWN']);

function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}
function scalar(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(name + ' must be a finite number from 0 to 1');
  }
  return value;
}
function iso(value) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw new TypeError('A valid timestamp is required');
  return new Date(value).toISOString();
}

export function createCompanionSimulation({ entityId, initialState = {} } = {}) {
  entityId = required(entityId, 'entityId');
  const physiology = Object.fromEntries(SCALARS.map(key => [key, scalar(initialState[key] ?? 0, key)]));
  let simulationTimeSeconds = 0;
  let consent = Object.freeze({ status: 'NOT_ASKED', independentOfArousal: true, actorId: null, updatedAt: null });
  function snapshot() {
    return Object.freeze({
      schema: 'nexus.companion-simulation.v1', entityId, simulationTimeSeconds,
      physiology: Object.freeze({ ...physiology }), consent,
      verification: Object.freeze({ status: 'UNMEASURED' })
    });
  }
  return Object.freeze({
    snapshot,
    updatePhysiology(patch = {}) {
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new TypeError('Physiology patch must be an object');
      for (const [key, value] of Object.entries(patch)) {
        if (!SCALARS.includes(key)) throw new TypeError('Unknown physiology variable: ' + key);
        physiology[key] = scalar(value, key);
      }
      return snapshot();
    },
    advanceTime(deltaSeconds) {
      if (typeof deltaSeconds !== 'number' || !Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
        throw new RangeError('deltaSeconds must be a finite non-negative number');
      }
      simulationTimeSeconds += deltaSeconds;
      return snapshot();
    },
    setConsent(status, { actorId, affirmative, at } = {}) {
      if (!CONSENT.includes(status)) throw new TypeError('Unknown consent status');
      if (status === 'GRANTED' && affirmative !== true) throw new Error('Consent must be explicitly and affirmatively granted');
      if (status === 'GRANTED' && !actorId) throw new TypeError('A consenting actorId is required');
      if (status === 'DECLINED' || status === 'WITHDRAWN') {
        consent = Object.freeze({ status, independentOfArousal: true, actorId: actorId ?? null, updatedAt: iso(at) });
      } else if (status === 'NOT_ASKED') {
        consent = Object.freeze({ status, independentOfArousal: true, actorId: null, updatedAt: iso(at) });
      } else {
        consent = Object.freeze({ status, independentOfArousal: true, actorId: required(actorId, 'actorId'), updatedAt: iso(at) });
      }
      return snapshot();
    },
    canBeginConsensualInteraction() {
      return consent.status === 'GRANTED' && Boolean(consent.actorId);
    }
  });
}

export { SCALARS as COMPANION_PHYSIOLOGY_VARIABLES, CONSENT as COMPANION_CONSENT_STATES };
