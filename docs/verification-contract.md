# Verification Verification Layer

Status: initial public verification substrate, 2026-12-14.

Verification is the evidence-aware verification layer for Nexus state transitions. It is not a claim of formal proof or universal correctness.

## Contract

- Evidence envelopes use the nexus.evidence.v1 schema.
- Evidence requires a non-empty source, valid ISO-8601 observation timestamp, non-empty method, and defined data.
- State advancement requires a typed evidence envelope.
- Provenance records validate source, method, observation timestamp, attached evidence, and parent shape.
- UNKNOWN, BLOCKED, and INCONCLUSIVE are terminal states in the current state machine.
- Verification receipts use versioned verification receipt and preserve per-check outcomes.

## Status semantics

| Status | Meaning |
|---|---|
| PASS | The named check passed under its stated contract. |
| FAIL | The check ran and failed. |
| UNMEASURED | The check has not been run or no measurement is available. |
| BLOCKED | A required transition or operation is not permitted. |
| INCONCLUSIVE | Evidence exists but does not support a decisive outcome. |

Receipt aggregation fails closed: FAIL outranks BLOCKED, which outranks INCONCLUSIVE, which outranks UNMEASURED. A receipt is PASS only when every included check passes.

## Limits

The current implementation is a deterministic application-level gate. It does not provide cryptographic signatures, trusted hardware attestation, external identity verification, formal verification, or a completed independent CI run. Those capabilities must not be implied by a PASS receipt.
