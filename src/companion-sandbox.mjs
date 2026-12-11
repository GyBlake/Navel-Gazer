const STATES = Object.freeze(['EMPTY', 'SEEDED', 'MOUNTED', 'RESET']);

function required(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}

function iso(value, name) {
  const candidate = value ?? new Date().toISOString();
  if (typeof candidate !== 'string' || !Number.isFinite(Date.parse(candidate))) throw new TypeError(name + ' must be a valid date-time');
  return new Date(candidate).toISOString();
}

export function createCompanionSandbox({ sandboxId, createdAt, clock = () => new Date().toISOString() } = {}) {
  sandboxId = required(sandboxId, 'sandboxId');
  const created = iso(createdAt ?? clock(), 'createdAt');
  let state = 'EMPTY';
  let epoch = 0;
  let entityId = null;
  const events = [{ sequence: 0, operation: 'CREATE', timestamp: created }];
  function record(operation, nextEntityId = undefined) {
    const event = { sequence: events.length, operation, timestamp: iso(clock(), 'clock') };
    if (nextEntityId) event.entityId = nextEntityId;
    events.push(Object.freeze(event));
  }
  function snapshot() {
    return Object.freeze({
      schema: 'nexus.companion-sandbox.v1',
      sandboxId, state, epoch, entityId, createdAt: created,
      events: Object.freeze(events.map(event => Object.freeze({ ...event })))
    });
  }
  return Object.freeze({
    snapshot,
    seed(genome) {
      if (state !== 'EMPTY' && state !== 'RESET') throw new Error('Sandbox must be empty before seeding');
      if (!genome || genome.schema !== 'nexus.companion-genome.v1' || !genome.identity?.entityId) {
        throw new TypeError('A valid Nexus companion genome is required');
      }
      entityId = required(genome.identity.entityId, 'genome.identity.entityId');
      state = 'SEEDED';
      record('SEED', entityId);
      return snapshot();
    },
    mount() {
      if (state !== 'SEEDED') throw new Error('Only a seeded sandbox can be mounted');
      state = 'MOUNTED';
      record('MOUNT', entityId);
      return snapshot();
    },
    reset() {
      if (state === 'EMPTY') throw new Error('Sandbox is already empty');
      epoch += 1;
      entityId = null;
      state = 'RESET';
      record('RESET');
      return snapshot();
    }
  });
}

export { STATES as COMPANION_SANDBOX_STATES };
