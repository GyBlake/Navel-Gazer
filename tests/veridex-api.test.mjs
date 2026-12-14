import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/veridex.mjs';

function response() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    end(value) { this.body = JSON.parse(value); }
  };
}

test('Veridex API self-test exercises evidence, allowed and blocked transitions', async () => {
  const res = response();
  await handler({ method: 'GET', url: '/api/veridex?selftest=1' }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.selfTest.status, 'PASS');
  assert.deepEqual(res.body.selfTest.checks.map(check => check.status), ['PASS', 'PASS', 'BLOCKED']);
  assert.equal(res.body.selfTest.receipt.status, 'BLOCKED');
});

test('Veridex API verifies evidence using the engine and returns a receipt', async () => {
  const res = response();
  await handler({
    method: 'POST',
    body: {
      operation: 'verify-evidence',
      input: {
        schema: 'nexus.evidence.v1',
        source: 'api-test',
        observedAt: '2026-12-14T08:00:00.000Z',
        method: 'fixture',
        data: { value: 1 }
      }
    }
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.check.status, 'PASS');
  assert.equal(res.body.receipt.status, 'PASS');
  assert.equal(res.body.receipt.schema, 'veridex.receipt.v1');
});

test('Veridex API preserves blocked transition outcomes', async () => {
  const res = response();
  await handler({
    method: 'POST',
    body: {
      operation: 'verify-transition',
      input: {
        state: { stage: 'UNKNOWN' },
        to: 'VALIDATED',
        evidence: {
          schema: 'nexus.evidence.v1',
          source: 'api-test',
          observedAt: '2026-12-14T08:00:00.000Z',
          method: 'fixture',
          data: {}
        }
      }
    }
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.check.status, 'BLOCKED');
  assert.equal(res.body.receipt.status, 'BLOCKED');
});

test('Veridex API validates imported receipt aggregation against the engine', async () => {
  const res = response();
  await handler({
    method: 'POST',
    body: {
      operation: 'inspect-receipt',
      input: {
        schema: 'veridex.receipt.v1',
        subject: 'Receipt fixture',
        observedAt: '2026-12-14T08:00:00.000Z',
        status: 'PASS',
        checks: [{ id: 'one', status: 'PASS', detail: 'Check passed.' }]
      }
    }
  }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.statusMatches, true);
  assert.equal(res.body.expectedStatus, 'PASS');
});
