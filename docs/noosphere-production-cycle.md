# Nexus noosphere: a bounded operational cycle

This is a real local pilot, not a fully autonomous noosphere or an episode of an existing series. It produces a 12-second original silent explanatory motion-card MP4, using a real CinemaSwarm checkout. No hosted inference, paid generation, music, publication, keys, or payment provider are involved.

## Reproduce

Requirements: Node 24+, Python 3.11+, FFmpeg/FFprobe with H.264 and drawtext, DejaVu Sans, Git, and an explicitly trusted clean CinemaSwarm checkout. Tested against CinemaSwarm commit `a2858475d02a8e844513fd5a2ef16c1ef9f04d7a`. Treat the trusted checkout as executable code. Choose an unused directory outside both source checkouts.

```sh
npm run cycle:local -- run ../CinemaSwarm ../noosphere-run --authorize-local
npm run cycle:local -- inspect ../noosphere-run
```

The host flag authorizes only this fixed local pilot, including technical take acceptance, not release or execution of arbitrary model instructions. A preexisting run directory is rejected. Incomplete runs must not be represented as accepted; create a new run directory for an explicit retry. A read-only inspection of an existing completed run verifies every artifact against the local seal without issuing a second contribution.

## Source to completion

1. Nexus writes a typed, scoped objective and technical acceptance criteria.
2. The durable supervisor accepts a stable event, hydrates the objective and proposes a fixed route. The host independently checks the authorization policy before executing each stage.
3. The canonical Nexus world seed adapter exports a non-canon pilot seed. The canonical CinemaSwarm Studio importer accepts three scenes and demonstrates repeat-import deduplication. The imported records and storyboard are saved.
4. A local silent take generator produces three original takes. CinemaSwarm's actual Python production engine preflights source hashes, duration and approvals and assembles the MP4. The pilot uses technical acceptance only; no creator canon gate, existing world estate, or franchise ledger is advanced.
5. Nexus independently recomputes SHA-256, probes output dimensions and duration, measures distinct decoded frame hashes and silence, checks take integrity, and sends the resulting receipt to the real Veridex local HTTP API. The unsigned audit envelope binds the output, objective and production digests. A non-PASS result stops acceptance.
6. Nexus returns a durable typed knowledge event with lineage from objective through production and verification. The existing world runtime records a **pending** contribution with no tokens, HP or actual commercial revenue awarded. All 20 artifacts are sealed with content hashes, including the objective, supervisor checkpoint, seed, Studio import, storyboard, takes, title/body source, silent source, production receipt, MP4, bound audit, knowledge event and contribution.

This is deterministic technical acceptance, not creative approval or independent verification of factual claims. The seal detects changes relative to a trusted local seal; anyone able to replace the entire folder and seal can forge it. Signing, trusted timestamping, authenticated cross-device persistence, a real hosted scheduler, hosted Studio handoff, semantic QA, human release approval, and evidence-calibrated marketplace valuation remain separate gates. No revenue or production film completion is asserted.

## Source contexts

- [Command](../bin/nexus-cycle.mjs)
- [Host composition](../src/cross-domain-cycle.mjs)
- [CinemaSwarm source adapter](../adapters/cinema-swarm/render-noosphere.py)
- [Dependent workflow map](../architecture/dependency-order.md)
