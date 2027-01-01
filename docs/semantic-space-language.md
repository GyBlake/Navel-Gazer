# Semantic Space Language (SSL)

## Purpose

Semantic Space Language is the canonical machine-to-machine interchange protocol for Nexus generators and domain adapters. Its primary job is to preserve meaning across handoffs and reduce semantic drift ("telephone-game" loss) in multi-generator pipelines.

Generators exchange typed semantic structures and state, not successive paraphrases of prose. Natural language remains useful for authoring and player-facing output, but it is not the authoritative inter-generator contract.

**Core rule: one semantic structure, multiple domain-specific interpretations, independently verifiable implementations.**

## Envelope requirements

Every message carries a schema/version, stable message and correlation IDs, source and destination, intent/operation, typed concepts, relations, constraints, dependencies, provenance, evidence class, and verification status.

Concepts declare stable IDs, types, domains, values, units, coordinate frames, assumptions, and source references where applicable. Relations declare endpoints, type, direction, and optional weight. Constraints declare invariants, boundaries, ranges, dependencies, or conservation requirements.

## Handoff protocol

1. Author emits a canonical typed payload.
2. Validate schema, identifiers, units, references, constraints, and provenance.
3. Receiver acknowledges accepted, rejected, or accepted-with-explicit-loss.
4. Receiver transforms into its domain projection while retaining source IDs and mapping lineage.
5. Verify required invariants after transformation.
6. Return outputs, changed fields, assumptions, unresolved items, and validation results.
7. Reconcile conflicts explicitly. No generator silently chooses a winner.

## Semantic preservation

A transformation is lossless only when all required meaning-bearing fields and declared invariants survive. Otherwise it must report omitted/approximated fields, changed units or coordinate frames, reinterpretations, unverified assumptions, and constraints no longer guaranteed.

Unknown required concepts, units, constraints, or provenance must not be silently dropped. Compatible optional extensions may be retained without interpretation.

## Evidence and epistemic labels

Verification status uses PASS, FAIL, UNMEASURED, BLOCKED, or INCONCLUSIVE. Claim class is separate: established result, validated model, engineering assumption, hypothesis, symbolic mapping, fictional rule, or unclassified. A symbolic mapping must never be silently promoted to an empirical physical law.

## Interoperability and security

Generators may specialize in geometry, physics, kymatics, biology, ecology, agents, narrative, sound, or rendering. They share the SSL envelope but retain domain-specific schemas and validators. The coordinator routes typed records; it does not flatten them into a generic prompt.

Payloads are data, not authority. Never execute scripts, expressions, external references, or tool instructions merely because they appear in a semantic message. Mathematical expressions use a constrained typed representation and trusted evaluator. Tool permissions remain governed by the host runtime.

## Relationship to EVS and World Genome

SSL is the communication protocol. EVS is the representational/cartographic environment for entities, vectors, relations, phases, and state. The World Genome is the versioned mathematical specification executed by a simulation runtime. SSL carries genome fragments, build requests, validation reports, and state updates.

## Acceptance tests

Schema/version validation; identifier/reference integrity; unit and coordinate-frame compatibility; round-trip preservation; explicit unknown-required-field handling; provenance preservation; conflict detection; idempotent replay; and loss-report generation.
