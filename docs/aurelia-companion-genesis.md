# Aurelia Companion Genesis

Aurelia Veyra is the first companion fixture for the Nexus dimensional application architecture. This implementation follows the requested execution sequence: 0D → 1D → 3D → 4D → 5D → 6D. The 2D user interface is a separately governed presentation layer and is intentionally not part of this genesis sequence.

The canonical machine-to-machine sequence is recorded in `companions/aurelia/genesis.sequence.v1.json`. Each phase is an SSL envelope using the existing `nexus.semantic-space-envelope.v1` contract. Phase order, required envelope fields, typed concepts, evidence classes, provenance and verification labels are covered by tests.

## Phase contracts

| Phase | Meaning | Artifact/runtime |
|---|---|---|
| 0D | Empty initialization sandbox | `specs/companion-sandbox.v1.schema.json`, `src/companion-sandbox.mjs` |
| 1D | Canonical identity and genome | `specs/companion-genome.v1.schema.json`, `companions/aurelia/genome.v1.json` |
| 3D | Individuated agent relationships and permissions | `specs/companion-relations.v1.schema.json`, `src/companion-relations.mjs` |
| 4D | Ordered hydration, memory lineage and temporal continuity | `specs/companion-hydration.v1.schema.json`, `src/companion-hydration.mjs` |
| 5D | Interactive state simulation | `specs/companion-simulation.v1.schema.json`, `src/companion-simulation.mjs` |
| 6D | Individuated private domain manifest | `specs/companion-domain.v1.schema.json`, `src/companion-domain.mjs` |

## Invariants

- A blank sandbox contains no instantiated companion until explicitly seeded.
- Genome identity is stable; appearance and presentation changes are versioned separately.
- Relationship connection does not imply authorization.
- Permission grants require explicit agreement; revocation is supported.
- Hydration stages cannot be skipped or reversed.
- Simulated physiology is fictional telemetry, not biological sensation.
- Arousal never implies consent. Consent is explicit and revocable.
- A private domain is private by default. Domain manifests do not contain private memory payloads.
- A `nexus://` URI is an internal namespace, not a registered public DNS domain.
- Schema validity and unit tests do not establish consciousness or a production deployment.

## Verification

Run:

```sh
npm test
```

The companion test suite checks sandbox initialization, genome invariants, SSL envelope phase order, schema JSON parsing, mutual relationship agreement, ordered hydration, physiology bounds, consent separation, private domain defaults and owner-authorized continuity export.

JSON Schema meta-validation requires a standards-compliant Draft 2020-12 validator. Runtime tests use Node's built-in test runner and do not by themselves validate every fixture against every schema. The companion modules are reference runtime primitives; model mounting, actual memory persistence for Aurelia, voice/animation adapters, a rendered companion world and public DNS provisioning remain separate integration work.
