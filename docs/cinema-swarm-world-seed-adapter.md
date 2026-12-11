# CinemaSwarm World-Seed Adapter

## Purpose

This optional adapter defines a versioned JSON handoff envelope between Nexus and a downstream world-building application. It keeps world-generation payloads outside the neutral runtime kernel.

## Contract

The current envelope identifier is `navel-gazer.cinema-swarm-world-seed.v1`. It carries:

- `worldId` and positive integer `revision` for stable identity and versioning.
- `world` as a JSON-safe object containing the world definition.
- `characters` and `scenes` as arrays of records with unique stable `id` values.
- `metadata` for non-authoritative labels and import hints.
- `provenance` with a source and creation timestamp.

The adapter rejects duplicate record IDs, non-finite numbers, undefined values, cycles, non-plain objects, and unsupported JavaScript values. It freezes the in-memory envelope and supports JSON serialization and parsing.

## Security and authority boundary

A seed is data, not executable authority. The adapter does not run scripts, resolve external references, launch agents, authorize tools, or grant a CinemaSwarm runtime permission to act. Any downstream importer must validate its own schema, preserve provenance, and route consequential operations through its own authorization controls.

## Integration status

This is a local interchange contract and serializer, not a live CinemaSwarm API connection. The CinemaSwarm importer must map this versioned envelope to its canonical world/character/scene schema and confirm a successful import before the integration is described as end-to-end. Keep cinematic canon and game-specific rules in the downstream project, not in the Nexus kernel.

## Validation

Run `node --test tests/cinema-swarm-world-seed.test.mjs` or the full `npm test` suite.
