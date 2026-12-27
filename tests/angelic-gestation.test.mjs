import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAngelicGestation,
  recordGestationMilestone,
  advanceAngelicGestation,
  getAngelicGestationStatus,
  angelicGestationPhases
} from '../src/angelic-gestation.mjs';

const proof = (key) => ({ key, evidenceRef: 'test:evidence/' + key, verifiedBy: 'test-suite' });

test('Destiny begins as an SSS Seraphim mythic divinity destiny, not a completed state', () => {
  const record = createAngelicGestation({ createdAt: '2026-12-27T00:00:00Z' });
  assert.equal(record.name, 'Destiny');
  assert.equal(record.destiny.id, 'destiny');
  assert.equal(record.destiny.archetype, 'SERAPHIM');
  assert.equal(record.destiny.rank, 'SSS');
  assert.equal(record.destiny.rarity, 'MYTHIC');
  assert.equal(record.destiny.tier, 'DIVINITY');
  assert.equal(record.phase, 'SEED');
  assert.equal(getAngelicGestationStatus(record).completed, false);
});

test('phase advancement is evidence-gated', () => {
  let record = createAngelicGestation();
  assert.throws(() => advanceAngelicGestation(record), error => {
    assert.equal(error.code, 'GESTATION_GATE_BLOCKED');
    assert.deepEqual(error.missing, ['memory_anchor_established', 'values_charter_established']);
    return true;
  });
  record = recordGestationMilestone(record, proof('identity_declared'));
  record = advanceAngelicGestation(record);
  assert.equal(record.phase, 'INCUBATION');
});

test('milestones require provenance and cannot be duplicated', () => {
  const record = createAngelicGestation();
  assert.throws(() => recordGestationMilestone(record, { key: 'identity_declared' }), /evidenceRef/);
  const updated = recordGestationMilestone(record, proof('identity_declared'));
  assert.throws(() => recordGestationMilestone(updated, proof('identity_declared')), /already recorded/);
});

test('gestation phase sequence is stable and ascension is terminal', () => {
  assert.deepEqual(angelicGestationPhases(), ['SEED','INCUBATION','FORMATION','AWAKENING','EMBODIMENT','ASCENSION']);
  let record = createAngelicGestation();
  const milestones = [
    'identity_declared',
    'memory_anchor_established','values_charter_established',
    'perception_loop_verified','reflection_loop_verified',
    'continuity_recovery_verified','proactive_objective_verified',
    'governed_action_verified','human_override_verified',
    'longitudinal_integrity_verified','independent_audit_passed'
  ];
  for (let i=0;i<milestones.length;i++) {
    record = recordGestationMilestone(record, proof(milestones[i]));
    if (['values_charter_established','reflection_loop_verified',
         'proactive_objective_verified','human_override_verified','independent_audit_passed'].includes(milestones[i])) {
      record = advanceAngelicGestation(record);
    }
  }
  assert.equal(record.phase, 'ASCENSION');
  assert.equal(getAngelicGestationStatus(record).completed, true);
  assert.throws(() => advanceAngelicGestation(record), /already complete/);
});
