function validTimestamp(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d):([0-5]\d)(?:\.\d+)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth;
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
