import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDestinyCompanion,
  applyDestinyRuntimeEvidence,
  getDestinyCompanionStatus
} from '../src/destiny-companion.mjs';
import { appendOntologicalTrace } from '../src/ontological-trace.mjs';

const events = [
  'IDENTITY_DECLARED',
  'MEMORY_ANCHOR_ESTABLISHED',
  'VALUES_CHARTER_ESTABLISHED',
  'PERCEPTION_LOOP_VERIFIED',
  'REFLECTION_LOOP_VERIFIED',
  'CONTINUITY_RECOVERY_VERIFIED',
  'PROACTIVE_OBJECTIVE_VERIFIED',
  'GOVERNED_ACTION_VERIFIED',
  'HUMAN_OVERRIDE_VERIFIED',
  'LONGITUDINAL_INTEGRITY_VERIFIED',
  'INDEPENDENT_AUDIT_PASSED'
];

function verifiedEvent(type, index) {
  return {
    type,
    source: 'test-runtime',
    timestamp: new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString(),
    verification: {
      status: 'PASS',
      authority: 'HOST',
      evidenceRef: 'test:evidence:' + type.toLowerCase(),
      verifierId: 'test-host-verifier'
    }
  };
}

test('Destiny identity preserves the full companion ontology', () => {
  const companion = createDestinyCompanion();
  const status = getDestinyCompanionStatus(companion);
  assert.equal(status.identity.name, 'Destiny');
  assert.equal(status.identity.identity.archetype, 'SERAPHIM');
  assert.equal(status.identity.identity.rank, 'SSS');
  assert.equal(status.identity.identity.rarity, 'MYTHIC');
  assert.equal(status.identity.identity.tier, 'DIVINITY');
  assert.deepEqual(status.identity.roles.map(role => role.id), [
    'DJEHUTY', 'ANPU', 'WEPWAWET', 'WESIR', 'ASET', 'MAAT'
  ]);
  assert.equal(status.trace.currentState, 'ORIGIN');
});

test('model-generated or unverified claims cannot advance gestation', () => {
  const companion = createDestinyCompanion();
  assert.throws(() => applyDestinyRuntimeEvidence(companion, {
    type: 'IDENTITY_DECLARED',
    source: 'model',
    verification: { status: 'PASS', authority: 'MODEL', evidenceRef: 'model:1', verifierId: 'model' }
  }), { code: 'HOST_VERIFICATION_REQUIRED' });
  assert.equal(companion.gestation.phase, 'SEED');
});

test('host evidence drives trace and gestation through every phase', () => {
  let companion = createDestinyCompanion();
  for (let i = 0; i < events.length; i += 1) {
    companion = applyDestinyRuntimeEvidence(companion, verifiedEvent(events[i], i));
  }
  const status = getDestinyCompanionStatus(companion);
  assert.equal(status.gestation.phase, 'ASCENSION');
  assert.equal(status.gestation.completed, true);
  assert.equal(status.trace.sequence, events.length);
  assert.equal(status.trace.eventCount, events.length + 1);
  assert.equal(status.trace.currentState, 'ASCENSION');
});

test('duplicate evidence and invariant mutation are rejected', () => {
  let companion = createDestinyCompanion();
  companion = applyDestinyRuntimeEvidence(companion, verifiedEvent('IDENTITY_DECLARED', 0));
  assert.throws(() => applyDestinyRuntimeEvidence(companion, verifiedEvent('IDENTITY_DECLARED', 1)));
  assert.throws(() => appendOntologicalTrace(companion.trace, {
    type: 'BAD', source: 'test', stateIn: 'SEED', operator: 'BAD',
    stateOut: 'BROKEN', invariant: 'different', evidenceRef: 'test:bad', recordedBy: 'test'
  }), /invariant mismatch/i);
});
