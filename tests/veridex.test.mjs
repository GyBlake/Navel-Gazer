import test from 'node:test';
import assert from 'node:assert/strict';
import { createEvidence } from '../src/evidence.mjs';
import { createState, advanceState } from '../src/state.mjs';
import { createVerificationReceipt, verifyEvidence, verifyTransition, VERIDEX_STATUS } from '../src/veridex.mjs';

test('evidence envelopes reject malformed timestamps and methods', () => {
  assert.throws(() => createEvidence({ source: 'test', observedAt: 'not-a-date', data: {} }), /timestamp/i);
  assert.throws(() => createEvidence({ source: 'test', observedAt: '2026-02-30T12:00:00Z', data: {} }), /timestamp/i);
  assert.throws(() => createEvidence({ source: 'test', method: ' ', data: {} }), /method/i);
  assert.equal(verifyEvidence({ schema: 'nexus.evidence.v1', source: 'test' }).status, VERIDEX_STATUS.FAIL);
});

test('valid evidence passes Veridex evidence verification', () => {
  const evidence = createEvidence({ source: 'unit-test', method: 'fixture', data: { value: 1 } });
  assert.equal(verifyEvidence(evidence).status, VERIDEX_STATUS.PASS);
});

test('transition verification distinguishes blocked transitions from failed evidence', () => {
  const state = createState('UNKNOWN');
  const evidence = createEvidence({ source: 'unit-test', method: 'fixture', data: {} });
  assert.equal(verifyTransition(state, 'VALIDATED', evidence).status, VERIDEX_STATUS.BLOCKED);
  assert.equal(verifyTransition(createState(), 'PARSED', { source: 'untyped' }).status, VERIDEX_STATUS.FAIL);
  assert.equal(verifyTransition(createState(), 'PARSED', evidence).status, VERIDEX_STATUS.PASS);
  assert.equal(advanceState(createState(), 'PARSED', evidence).stage, 'PARSED');
});

test('verification receipts preserve check-level outcomes and fail closed', () => {
  const receipt = createVerificationReceipt({
    subject: 'Navel-Gazer state gate',
    checks: [
      { id: 'evidence', status: 'PASS', detail: 'Typed evidence accepted.' },
      { id: 'external-ci', status: 'UNMEASURED', detail: 'CI has not run.' }
    ]
  });
  assert.equal(receipt.schema, 'veridex.receipt.v1');
  assert.equal(receipt.status, VERIDEX_STATUS.UNMEASURED);
  assert.throws(() => createVerificationReceipt({ subject: 'bad', checks: [] }), /at least one/i);
  assert.throws(() => createVerificationReceipt({ subject: 'bad', checks: [
    { id: 'same', status: 'PASS', detail: 'first' },
    { id: 'same', status: 'PASS', detail: 'second' }
  ] }), /unique/i);
});
