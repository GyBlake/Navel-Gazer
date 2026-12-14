import { isEvidence } from './evidence.mjs';

function validTimestamp(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth;
}

export function createProvenance({ source, method='unspecified', observedAt=new Date().toISOString(), evidence=null, parent=null } = {}) {
  if (typeof source !== 'string' || !source.trim()) throw new TypeError('source must be non-empty');
  if (typeof method !== 'string' || !method.trim()) throw new TypeError('method must be non-empty');
  if (!validTimestamp(observedAt)) throw new TypeError('observedAt must be a valid timestamp');
  if (evidence !== null && !isEvidence(evidence)) throw new TypeError('evidence must be Nexus evidence');
  if (parent !== null && !isProvenance(parent)) throw new TypeError('parent must be Nexus provenance');
  return Object.freeze({
    schema: 'nexus.provenance.v1',
    source: source.trim(),
    method: method.trim(),
    observedAt,
    evidence,
    parent
  });
}

export function isProvenance(value) {
  return Boolean(
    value &&
    value.schema === 'nexus.provenance.v1' &&
    typeof value.source === 'string' && value.source.trim() &&
    typeof value.method === 'string' && value.method.trim() &&
    validTimestamp(value.observedAt) &&
    (value.evidence === null || value.evidence === undefined || isEvidence(value.evidence)) &&
    (value.parent === null || value.parent === undefined || value.parent.schema === 'nexus.provenance.v1')
  );
}

/**
 * Return a provenance chain from the supplied node to its ancestors.
 * Reject cycles and chains beyond maxDepth rather than looping forever or
 * allowing malformed input to consume unbounded time and memory.
 */
export function lineage(provenance, { maxDepth=10_000 } = {}) {
  if (!Number.isInteger(maxDepth) || maxDepth < 1) {
    throw new TypeError('maxDepth must be a positive integer');
  }
  if (provenance !== null && provenance !== undefined && !isProvenance(provenance)) {
    throw new TypeError('Valid provenance required');
  }

  const result = [];
  const visited = new Set();
  let cursor = provenance ?? null;
  while (cursor) {
    if (!isProvenance(cursor)) throw new TypeError('Invalid provenance node in lineage');
    if (visited.has(cursor)) throw new Error('Provenance lineage cycle detected');
    if (result.length >= maxDepth) throw new RangeError('Provenance lineage exceeds maxDepth');
    visited.add(cursor);
    result.push(cursor);
    cursor = cursor.parent ?? null;
  }
  return result;
}
