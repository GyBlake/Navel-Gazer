import { createVerificationReceipt, verifyEvidence, verifyTransition, VERIDEX_STATUS } from './veridex.mjs';

export const MAX_RECEIPT_BODY_BYTES = 128_000;
const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  res.end(JSON.stringify(body));
};
const bad = (res, status, error) => send(res, status, { error });

export default async function handler(req, res) {
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('cache-control', 'no-store');
  if (req.method === 'GET') {
    const info = { available: true, engine: 'veridex', schema: 'veridex.receipt.v1', operations: ['verify-evidence', 'verify-transition', 'inspect-receipt'] };
    if (new URL(req.url ?? '/', 'https://veridex.local').searchParams.get('selftest') === '1') {
      const observedAt = new Date().toISOString();
      const evidence = { schema: 'nexus.evidence.v1', source: 'veridex.self-test', observedAt, method: 'engine-self-test', data: { fixture: true } };
      const allowedTransition = verifyTransition({ stage: 'OBSERVED' }, 'PARSED', evidence);
      const blockedTransition = verifyTransition({ stage: 'UNKNOWN' }, 'VALIDATED', evidence);
      const checks = [
        verifyEvidence(evidence),
        { ...allowedTransition, id: 'transition-allowed' },
        { ...blockedTransition, id: 'transition-blocked' }
      ];
      const receipt = createVerificationReceipt({ subject: 'Veridex engine self-test', observedAt, checks });
      const passed = checks[0].status === 'PASS' && checks[1].status === 'PASS' && checks[2].status === 'BLOCKED' && receipt.status === 'BLOCKED';
      return send(res, 200, { ...info, selfTest: { status: passed ? 'PASS' : 'FAIL', checks, receipt } });
    }
    return send(res, 200, info);
  }
  if (req.method !== 'POST') {
    res.setHeader('allow', 'GET, POST');
    return bad(res, 405, 'Method not allowed.');
  }
  try {
    const input = req.body;
    if (!input || typeof input !== 'object' || Array.isArray(input)) return bad(res, 400, 'A JSON object is required.');
    if (Buffer.byteLength(JSON.stringify(input), 'utf8') > MAX_RECEIPT_BODY_BYTES) return bad(res, 413, 'Request exceeds the 128 KB limit.');
    const { operation, input: payload } = input;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return bad(res, 400, 'Verification input must be a JSON object.');
    if (operation === 'verify-evidence') {
      const check = verifyEvidence(payload.evidence ?? payload);
      const receipt = createVerificationReceipt({ subject: 'Evidence envelope verification', checks: [check] });
      return send(res, 200, { check, receipt });
    }
    if (operation === 'verify-transition') {
      const check = verifyTransition(payload.state, payload.to, payload.evidence);
      const receipt = createVerificationReceipt({ subject: 'State transition verification', checks: [check] });
      return send(res, 200, { check, receipt });
    }
    if (operation === 'inspect-receipt') {
      if (payload.schema !== 'veridex.receipt.v1') return bad(res, 400, 'Unsupported receipt schema.');
      // Imported evidence must provide its own timestamp and declared outcome.
      // Never synthesize missing provenance or silently accept an unknown status.
      if (typeof payload.observedAt !== 'string') return bad(res, 400, 'Imported receipt requires observedAt.');
      if (!Object.values(VERIDEX_STATUS).includes(payload.status)) return bad(res, 400, 'Imported receipt requires a recognized declared status.');
      const canonical = createVerificationReceipt({ subject: payload.subject, observedAt: payload.observedAt, checks: payload.checks });
      return send(res, 200, { receipt: canonical, expectedStatus: canonical.status, declaredStatus: payload.status, statusMatches: payload.status === canonical.status });
    }
    return bad(res, 400, 'Unknown verification operation.');
  } catch (error) {
    return bad(res, 400, error instanceof TypeError ? error.message : 'Verification could not be completed.');
  }
}
