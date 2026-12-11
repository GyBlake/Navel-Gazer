import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCinemaSwarmWorldSeed,
  validateCinemaSwarmWorldSeed,
  serializeCinemaSwarmWorldSeed,
  parseCinemaSwarmWorldSeed,
  CINEMA_SWARM_WORLD_SEED_SCHEMA
} from '../adapters/cinema-swarm/world-seed.mjs';

const fixture = () => ({
  worldId:'archipelago-01',
  revision:1,
  world:{name:'The Azure Reach', genre:'mythic maritime fantasy', rules:{travel:'sailing'}},
  characters:[{id:'jelani', role:'protagonist'}],
  scenes:[{id:'opening-01', location:'fishing-village'}],
  metadata:{language:'en', tags:['archipelago','coming-of-age']},
  provenance:{source:'nexus-local-seed', createdAt:'2026-12-11T00:00:00.000Z', sourceRevision:'seed-001'}
});

test('creates an immutable versioned world-seed handoff envelope', () => {
  const envelope = createCinemaSwarmWorldSeed(fixture());
  assert.equal(envelope.schema, CINEMA_SWARM_WORLD_SEED_SCHEMA);
  assert.equal(envelope.worldId, 'archipelago-01');
  assert.equal(envelope.characters[0].id, 'jelani');
  assert.equal(Object.isFrozen(envelope), true);
  assert.equal(Object.isFrozen(envelope.world.rules), true);
  assert.equal(validateCinemaSwarmWorldSeed(envelope).valid, true);
});

test('rejects missing identity, invalid revision, duplicate character or scene IDs', () => {
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), worldId:' '}), /worldId/);
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), revision:0}), /revision/);
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), characters:[{id:'x'},{id:'x'}]}), /duplicate id/);
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), scenes:[{id:'s'},{id:'s'}]}), /duplicate id/);
});

test('rejects non-JSON values, cycles, and non-finite numbers', () => {
  const cyclic = {}; cyclic.self = cyclic;
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), world:cyclic}), /circular/);
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), world:{energy:Infinity}}), /non-finite/);
  assert.throws(() => createCinemaSwarmWorldSeed({...fixture(), metadata:{missing:undefined}}), /undefined/);
});

test('serialization round-trips without changing the envelope contract', () => {
  const envelope = createCinemaSwarmWorldSeed(fixture());
  const serialized = serializeCinemaSwarmWorldSeed(envelope);
  const restored = parseCinemaSwarmWorldSeed(serialized);
  assert.deepEqual(restored, envelope);
  assert.equal(Object.isFrozen(restored), true);
});

test('validation returns structured failure and parser rejects invalid payloads', () => {
  const invalid = {...fixture(), schema:'unknown'};
  assert.equal(validateCinemaSwarmWorldSeed(invalid).valid, false);
  assert.throws(() => parseCinemaSwarmWorldSeed('{bad json'), /valid JSON/);
  assert.throws(() => serializeCinemaSwarmWorldSeed(invalid), /schema/);
});
