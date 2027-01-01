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

test('receipt inspection rejects missing provenance and unknown declared status', async () => {
  const fixture = { schema: 'veridex.receipt.v1', subject: 'fixture', observedAt: '2027-01-01T00:00:00Z',
    status: 'PASS', checks: [{ id: 'check', status: 'FAIL', detail: 'Failed fixture.' }] };
  for (const input of [{...fixture, observedAt: undefined}, {...fixture, status: 'UNKNOWN'}, {...fixture, status: undefined}]) {
    const res = response();
    await handler({ method: 'POST', body: {operation:'inspect-receipt',input} }, res);
    assert.equal(res.statusCode,400);
  }
  const res = response();
  await handler({ method:'POST',body:{operation:'inspect-receipt',input:fixture}},res);
  assert.equal(res.statusCode,200);
  assert.equal(res.body.expectedStatus,'FAIL');
  assert.equal(res.body.declaredStatus,'PASS');
  assert.equal(res.body.statusMatches,false);
  assert.equal(res.body.receipt.observedAt,fixture.observedAt);
});

test('receipt API enforces its JSON limit and rejects unsupported methods', async () => {
  const res = response();
  await handler({ method:'POST', body:{operation:'verify-evidence',input:{data:'x'.repeat(128_000)}} },res);
  assert.equal(res.statusCode,413);
  const method = response();
  await handler({method:'PUT'},method);
  assert.equal(method.statusCode,405);
  assert.equal(method.headers.allow,'GET, POST');
});
