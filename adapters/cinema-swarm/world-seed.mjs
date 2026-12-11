const SCHEMA = 'navel-gazer.cinema-swarm-world-seed.v1';
const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;

function requiredString(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(name + ' must be a non-empty string');
  return value.trim();
}

function jsonValue(value, path='$', ancestors=new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(path + ' must not contain non-finite numbers');
    return value;
  }
  if (typeof value !== 'object') throw new TypeError(path + ' must contain only JSON values');
  if (ancestors.has(value)) throw new TypeError(path + ' must not contain circular references');
  ancestors.add(value);
  let result;
  if (Array.isArray(value)) {
    result = value.map((item, index) => jsonValue(item, path + '[' + index + ']', ancestors));
  } else {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) throw new TypeError(path + ' must be a plain object');
    result = {};
    for (const key of Object.keys(value)) {
      if (value[key] === undefined) throw new TypeError(path + '.' + key + ' must not be undefined');
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') {
        throw new TypeError(path + '.' + key + ' is not an allowed property');
      }
      result[key] = jsonValue(value[key], path + '.' + key, ancestors);
    }
  }
  ancestors.delete(value);
  return result;
}

function freezeDeep(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeDeep(child);
    Object.freeze(value);
  }
  return value;
}

function normalizeRecords(records, name) {
  if (!Array.isArray(records)) throw new TypeError(name + ' must be an array');
  const seen = new Set();
  return records.map((record, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new TypeError(name + '[' + index + '] must be an object');
    }
    const copy = jsonValue(record, name + '[' + index + ']');
    const id = requiredString(copy.id, name + '[' + index + '].id');
    if (!ID_PATTERN.test(id)) throw new TypeError(name + '[' + index + '].id must be a stable identifier');
    if (seen.has(id)) throw new TypeError(name + ' contains duplicate id: ' + id);
    seen.add(id);
    return copy;
  });
}

/**
 * Build a versioned, JSON-safe handoff envelope. This adapter defines a
 * repository-owned interchange contract; it does not call CinemaSwarm APIs.
 */
export function createCinemaSwarmWorldSeed({
  worldId, revision=1, world, characters=[], scenes=[], metadata={}, provenance
} = {}) {
  worldId = requiredString(worldId, 'worldId');
  if (!ID_PATTERN.test(worldId)) throw new TypeError('worldId must be a stable identifier');
  if (!Number.isSafeInteger(revision) || revision < 1) throw new TypeError('revision must be a positive safe integer');
  if (!world || typeof world !== 'object' || Array.isArray(world)) throw new TypeError('world must be an object');
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw new TypeError('metadata must be an object');
  if (!provenance || typeof provenance !== 'object' || Array.isArray(provenance)) throw new TypeError('provenance must be an object');
  const normalizedProvenance = jsonValue(provenance, 'provenance');
  normalizedProvenance.source = requiredString(normalizedProvenance.source, 'provenance.source');
  normalizedProvenance.createdAt = requiredString(normalizedProvenance.createdAt, 'provenance.createdAt');
  const envelope = {
    schema:SCHEMA,
    worldId,
    revision,
    world:jsonValue(world, 'world'),
    characters:normalizeRecords(characters, 'characters'),
    scenes:normalizeRecords(scenes, 'scenes'),
    metadata:jsonValue(metadata, 'metadata'),
    provenance:normalizedProvenance
  };
  return freezeDeep(envelope);
}

export function validateCinemaSwarmWorldSeed(value) {
  try {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('envelope must be an object');
    if (value.schema !== SCHEMA) throw new TypeError('schema must be ' + SCHEMA);
    createCinemaSwarmWorldSeed(value);
    return Object.freeze({valid:true, errors:Object.freeze([])});
  } catch (error) {
    return Object.freeze({
      valid:false,
      errors:Object.freeze([Object.freeze({
        code:'INVALID_WORLD_SEED',
        message:typeof error?.message === 'string' ? error.message : 'Invalid world seed envelope'
      })])
    });
  }
}

export function serializeCinemaSwarmWorldSeed(envelope) {
  const validation = validateCinemaSwarmWorldSeed(envelope);
  if (!validation.valid) throw new TypeError(validation.errors[0].message);
  return JSON.stringify(envelope, null, 2) + '\n';
}

export function parseCinemaSwarmWorldSeed(serialized) {
  if (typeof serialized !== 'string') throw new TypeError('serialized world seed must be a string');
  let parsed;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new TypeError('serialized world seed must be valid JSON');
  }
  const validation = validateCinemaSwarmWorldSeed(parsed);
  if (!validation.valid) throw new TypeError(validation.errors[0].message);
  return createCinemaSwarmWorldSeed(parsed);
}

export const CINEMA_SWARM_WORLD_SEED_SCHEMA = SCHEMA;
