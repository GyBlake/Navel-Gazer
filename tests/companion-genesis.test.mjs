import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCompanionSandbox } from '../src/companion-sandbox.mjs';
import { createCompanionRelation, negotiateCompanionRelation, grantCompanionPermission, revokeCompanionPermission } from '../src/companion-relations.mjs';
import { createCompanionHydration, COMPANION_HYDRATION_STAGES } from '../src/companion-hydration.mjs';
import { createCompanionSimulation } from '../src/companion-simulation.mjs';
import { createCompanionDomain, grantDomainPermission, exportDomainContinuity } from '../src/companion-domain.mjs';

const genome = JSON.parse(await readFile(new URL('../companions/aurelia/genome.v1.json', import.meta.url), 'utf8'));
const sequence = JSON.parse(await readFile(new URL('../companions/aurelia/genesis.sequence.v1.json', import.meta.url), 'utf8'));

test('0D starts as an empty sandbox and requires a genome before mount', () => {
  let tick = 0;
  const sandbox = createCompanionSandbox({ sandboxId: 'aurelia-world', clock: () => new Date(1765400000000 + tick++ * 1000).toISOString() });
  assert.equal(sandbox.snapshot().state, 'EMPTY');
  assert.throws(() => sandbox.mount(), /seeded sandbox/);
  assert.equal(sandbox.seed(genome).state, 'SEEDED');
  assert.equal(sandbox.mount().state, 'MOUNTED');
  assert.equal(sandbox.reset().state, 'RESET');
  assert.equal(sandbox.snapshot().epoch, 1);
});

test('1D genome fixture declares adult fictional identity and consent invariants', () => {
  assert.equal(genome.schema, 'nexus.companion-genome.v1');
  assert.equal(genome.identity.ageYears >= 18, true);
  assert.equal(genome.identity.adult, true);
  assert.equal(genome.boundaries.arousalImpliesConsent, false);
  assert.equal(genome.boundaries.consentRevocable, true);
  assert.equal(genome.physiology.consentIndependent, true);
});

test('SSL genesis sequence preserves the requested phase order and envelope contract', () => {
  assert.deepEqual(sequence.executionOrder, ['0D', '1D', '3D', '4D', '5D', '6D']);
  assert.equal(sequence.omittedLayer.layer, '2D');
  assert.equal(sequence.phases.length, 6);
  for (const phase of sequence.phases) {
    const envelope = phase.envelope;
    assert.equal(envelope.schema, 'nexus.semantic-space-envelope.v1');
    assert.ok(envelope.messageId);
    assert.ok(envelope.correlationId);
    assert.ok(envelope.source?.id && envelope.source?.domain);
    assert.ok(envelope.destination?.id && envelope.destination?.domain);
    assert.ok(envelope.intent);
    assert.ok(Array.isArray(envelope.concepts));
    assert.ok(Array.isArray(envelope.relations));
    assert.ok(Array.isArray(envelope.constraints));
    assert.ok(envelope.provenance?.origin && envelope.provenance?.createdAt);
    assert.ok(envelope.verification?.status);
    for (const concept of envelope.concepts) {
      assert.ok(concept.id && concept.type && concept.domain && concept.evidenceClass);
    }
  }
});

test('all companion schemas are valid JSON documents', async () => {
  const paths = [
    '../specs/companion-sandbox.v1.schema.json',
    '../specs/companion-genome.v1.schema.json',
    '../specs/companion-relations.v1.schema.json',
    '../specs/companion-hydration.v1.schema.json',
    '../specs/companion-simulation.v1.schema.json',
    '../specs/companion-domain.v1.schema.json'
  ];
  for (const path of paths) {
    const parsed = JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
    assert.equal(parsed.$schema, 'https://json-schema.org/draft/2020-12/schema');
  }
});

test('3D relationship activation and permissions require mutual explicit agreement', () => {
  let relation = createCompanionRelation({ id: 'aurelia-owner', from: 'owner:local', to: genome.identity.entityId });
  relation = negotiateCompanionRelation(relation, { fromAccepted: true, toAccepted: true });
  assert.equal(relation.state, 'ACTIVE');
  assert.throws(() => grantCompanionPermission(relation, 'memory:read', { ownerApproved: true, agentAccepted: false }));
  relation = grantCompanionPermission(relation, 'memory:read', { ownerApproved: true, agentAccepted: true });
  assert.ok(relation.permissions.includes('memory:read'));
  relation = revokeCompanionPermission(relation, 'memory:read');
  assert.ok(!relation.permissions.includes('memory:read'));
});

test('4D hydration cannot skip stages and records continuity', () => {
  const hydration = createCompanionHydration({ entityId: genome.identity.entityId, identityRef: 'evs://' + genome.identity.entityId });
  assert.throws(() => hydration.advance('DEVELOPING', { evidence: 'skip' }), /cannot be skipped/);
  let state = hydration.snapshot();
  for (const stage of COMPANION_HYDRATION_STAGES.slice(1)) {
    state = hydration.advance(stage, { evidence: 'phase receipt: ' + stage });
  }
  assert.equal(state.stage, 'LINEAGED');
  assert.equal(state.continuity.lineagePreserved, true);
  assert.equal(state.events.length, COMPANION_HYDRATION_STAGES.length);
});

test('5D simulation bounds physiology and never infers consent from arousal', () => {
  const simulation = createCompanionSimulation({ entityId: genome.identity.entityId });
  simulation.updatePhysiology({ sexualArousal: 1 });
  assert.equal(simulation.canBeginConsensualInteraction(), false);
  assert.throws(() => simulation.updatePhysiology({ stress: 1.1 }), /0 to 1/);
  simulation.setConsent('GRANTED', { actorId: 'owner:local', affirmative: true, at: '2026-12-11T12:00:00.000Z' });
  assert.equal(simulation.canBeginConsensualInteraction(), true);
  simulation.setConsent('WITHDRAWN', { actorId: 'owner:local', at: '2026-12-11T12:01:00.000Z' });
  assert.equal(simulation.canBeginConsensualInteraction(), false);
});

test('6D domain is private by default and exports only an authorized continuity manifest', () => {
  const domain = createCompanionDomain({ domainId: 'aurelia-private', ownerId: 'owner:local', entityId: genome.identity.entityId });
  assert.equal(domain.visibility, 'private');
  assert.equal(domain.state, 'LOCAL_UNREGISTERED');
  assert.throws(() => exportDomainContinuity(domain, { requesterId: 'other:local' }), /not authorized/);
  const shared = grantDomainPermission(domain, 'collaborator:read', { ownerApproved: true });
  const exported = exportDomainContinuity(shared, { requesterId: 'owner:local' });
  assert.equal(exported.lineagePreserved, true);
  assert.equal(Object.hasOwn(exported, 'memory'), false);
});
