# Upstream dependency reconciliation

A functional context is not a temporal or architectural dependency rank. A
verification record schema must exist before execution; a concrete verification
receipt can only exist after evidence is produced. A composition root imports
its constituents, so it is a downstream assembler, not a boot primitive.

## Audit result and actual repair

1. **Evidence primitive vs. verification:** the evidence envelope is a
   foundational record consumed by provenance, events, state, runtime, and
   Veridex. Its context is now foundation; the Veridex analyzer and verdict
   service remain in verification. These are different points in the cycle.
2. **Composition mislabeled as substrate:** the export barrel, system
   composition and reference application aggregate dependencies. They are now
   indexed in a distinct downstream composition context. The executable stages
   put every imported dependency first.
3. **Real adapter inversion:** the local Veridex server imported the hosted API
   entry point. The common receipt handler now lives in
   src/veridex-receipt-handler.mjs, consumed independently by the local server
   and hosted API; the existing hosted default-handler interface is preserved.
   The filesystem adapter is similarly a governed adapter, not an independent
   persistence primitive.
4. **Workflow prerequisites:** mandate, identity, evidence shape, constraints,
   schema and acceptance criteria are defined upstream. Execution creates
   observations downstream, then verification and accepted checkpoint follow.
   Feedback re-enters only on a new revision.

## Enforced dependency contracts

The separately maintained dependency policy specifies eight explicit strata,
from primitives to verification/build. Every tracked executable module has
exactly one stratum. A literal import/re-export or direct test-import must
resolve to a prerequisite at the same or earlier stratum. A deterministic
topological sort orders dependencies before consumers within each stratum;
cycles, unresolved local module references and inversion fail validation. Every workflow stage declares artifacts
it requires from prior stages and what artifact it produces. The gate rejects
missing, forward or circular stage prerequisites.

The existing context index generator emits a separate dependency-first
schedule. CI runs the context check and fails if a module is misplaced, a cycle
is introduced, a stage prerequisite refers forward, or the generated order is
stale. This is not a claim that the full living Nexus supervisor or CinemaSwarm
production pipeline is already operational: observed static source references
and declared workflow contracts are audited, not every dynamic effect.

View the [generated order](../architecture/dependency-order.md), the
[dependency contract](../architecture/dependency-policy.json), or run:

    npm run context:query -- --dependencies src/local-app-server.mjs

This returns direct and transitive prerequisites and downstream consumers,
rather than conflating functional similarity with causal ordering.
