const STAGES = Object.freeze(['CONCEIVED', 'INCUBATING', 'DEVELOPING', 'EXAMINED', 'MATERIALIZED', 'LINEAGED']);

function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}

function timestamp(value) {
  const candidate = value ?? new Date().toISOString();
  if (typeof candidate !== 'string' || !Number.isFinite(Date.parse(candidate))) throw new TypeError('A valid timestamp is required');
  return new Date(candidate).toISOString();
}

export function createCompanionHydration({ entityId, identityRef, clock = () => new Date().toISOString() } = {}) {
  entityId = required(entityId, 'entityId');
  identityRef = required(identityRef, 'identityRef');
  let stage = 'CONCEIVED';
  let revision = 0;
  const events = [{ sequence: 0, stage, timestamp: timestamp(clock()) }];
  function snapshot() {
    return Object.freeze({
      schema: 'nexus.companion-hydration.v1', entityId, stage, revision,
      events: Object.freeze(events.map(event => Object.freeze({ ...event }))),
      continuity: Object.freeze({ identityRef, lineagePreserved: true, parentRevision: Math.max(1, revision) })
    });
  }
  return Object.freeze({
    snapshot,
    advance(nextStage, { evidence, at } = {}) {
      const currentIndex = STAGES.indexOf(stage);
      if (STAGES[currentIndex + 1] !== nextStage) throw new Error('Hydration stages cannot be skipped or reversed');
      if (typeof evidence !== 'string' || !evidence.trim()) throw new TypeError('Stage evidence is required');
      stage = nextStage;
      revision += 1;
      events.push(Object.freeze({ sequence: events.length, stage, timestamp: timestamp(at ?? clock()), evidence: evidence.trim() }));
      return snapshot();
    },
    appendContinuityEvent({ kind, source, summary, at } = {}) {
      kind = required(kind, 'kind');
      source = required(source, 'source');
      summary = required(summary, 'summary');
      const event = Object.freeze({
        sequence: events.length, stage, timestamp: timestamp(at ?? clock()),
        evidence: 'continuity:' + JSON.stringify({ kind, source, summary })
      });
      events.push(event);
      return snapshot();
    }
  });
}

export { STAGES as COMPANION_HYDRATION_STAGES };
