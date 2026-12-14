import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvidence } from '../src/evidence.mjs';
import { createState, advanceState, canAdvanceState, sequence } from '../src/state.mjs';

const evidence = source => createEvidence({ source, data: { fixture: true }, method: 'automated-test' });

test('state model exposes explicit stages', () => {
  assert.deepEqual(sequence(), [
    'OBSERVED', 'PARSED', 'NORMALIZED', 'VALIDATED', 'DERIVED',
    'UNKNOWN', 'BLOCKED', 'INCONCLUSIVE'
  ]);
});

test('validated state requires typed evidence at every transition', () => {
  let state = createState();
  state = advanceState(state, 'PARSED', evidence('test'));
  state = advanceState(state, 'NORMALIZED', evidence('test'));
  state = advanceState(state, 'VALIDATED', evidence('test'));
  assert.equal(state.stage, 'VALIDATED');
  assert.equal(state.evidence.schema, 'nexus.evidence.v1');
});

test('promotion without evidence or with an untyped object is rejected', () => {
  const state = createState('OBSERVED');
  assert.throws(() => advanceState(state, 'PARSED'));
  assert.throws(() => advanceState(state, 'PARSED', { source: 'test' }), /valid Nexus evidence/i);
});

test('uncertain states are not silently promoted', () => {
  const unknown = createState('UNKNOWN', evidence('insufficient-evidence'));
  assert.equal(canAdvanceState(unknown.stage, 'VALIDATED'), false);
  assert.throws(() => advanceState(unknown, 'VALIDATED', evidence('test')));
});

test('normalized state may derive only with typed evidence', () => {
  const normalized = createState('NORMALIZED', evidence('test'));
  const derived = advanceState(normalized, 'DERIVED', evidence('test'));
  assert.equal(derived.stage, 'DERIVED');
});

test('createState rejects malformed attached evidence', () => {
  assert.throws(() => createState('UNKNOWN', { reason: 'not evidence' }), /evidence record/i);
});
