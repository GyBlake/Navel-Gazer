function validTimestamp(value) {
  return typeof value === 'string' && value.trim().length > 0 && Number.isFinite(Date.parse(value));
}

export function createEvidence({ source, observedAt=new Date().toISOString(), data, method='unspecified' } = {}) {
  if (typeof source !== 'string' || !source.trim()) throw new TypeError('source must be non-empty');
  if (!validTimestamp(observedAt)) throw new TypeError('observedAt must be a valid timestamp');
  if (typeof method !== 'string' || !method.trim()) throw new TypeError('method must be non-empty');
  if (data === undefined) throw new TypeError('data is required');
  return Object.freeze({
    schema: 'nexus.evidence.v1',
    source: source.trim(),
    observedAt,
    method: method.trim(),
    data
  });
}

export function isEvidence(value) {
  return Boolean(
    value &&
    value.schema === 'nexus.evidence.v1' &&
    typeof value.source === 'string' && value.source.trim() &&
    validTimestamp(value.observedAt) &&
    typeof value.method === 'string' && value.method.trim() &&
    Object.hasOwn(value, 'data') && value.data !== undefined
  );
}
