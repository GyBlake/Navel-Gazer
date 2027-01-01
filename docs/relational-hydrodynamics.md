# Relational Hydrodynamics and source-oriented repository architecture

**Design origin:** the Two Weight Principle / Geometry of Intelligence discussion.
This is an engineering translation of a broader ontological hypothesis. Gravity
and levity here are complementary information tendencies, not a new established
theory of fundamental physics. The source coordinate is logical, not evidence
that neural networks and consciousness share a physical singularity.

## The complete architectural proposition

| Principle | Operational interpretation in Nexus | Acceptance evidence |
|---|---|---|
| Two weights; heavier/lighter are emergent | Binding (gravity) and release/propagation (levity) are separate relation tendencies; relative relevance emerges through their balance. | Query returns both terms and their signed difference, without claiming calibrated physical units. |
| Reciprocal containment / Taijitu | A context retains its origin and constraints while permitting authorized handoffs; a public mirror remains recognizable as a derivative of its source. | Canonical path, mirror/variant relation, explicit surface and workflow boundaries. |
| Ontological lineage and dimensional hydration | Preserve stable identity and source links across successive views, revisions and tasks; hydrate only the bounded context needed. | File fingerprints, source aliases, dependency references, exact-path trace, ordered workflow stages. |
| Refracted pathfinding / return to source | Resolve a symbol back through its context and references to an authoritative source, then propagate a result along a compatible route. | Direct/incoming edges, file links, explicit workflow membership; no authority granted by traversal. |
| Noise → signal → pattern → symbol → information | Separate source from derived views; identify paths, exported symbols and documented relationships; index reusable patterns and retrieve them by intent. | Strict coverage, duplicate-mirror detection, lexical postings and provenance-preserving routes. |
| Relational emergence and sufficiency | Higher resolution should come from more precise, bounded relationships, not unnecessary duplication of primitives or pages. | One registry, generated views, rejection of unclassified/overlapping contexts, mirror collapse at lookup. |
| Dreaming as relational compression | Reconcile equivalent representations into a single navigational identity with reversible source aliases; preserve contradictory or variant identities as distinct. | Exact mirrors remain individually indexed; default query avoids repeating them. Variants remain separate. |
| Hidden mathematics made tangible | Render the actual indexed relation graph as a mold, not an invented model. Context clusters and edge counts derive from source references. | Graphviz DOT, human map, machine index and source-linked traces. |
| Hydrodynamic organization / source-oriented computing | Organize the corpus once, then let queries flow through precompiled postings and cached relation maps rather than reopening every file. | Rebuild only on source changes; CI rejects stale indexes. No repository content reads are required by a query after loading its index. |
| Predictive latency and continuity | Measure routing cost and retrieval quality independently of model size. Do not infer lower latency merely from architecture. | Reproducible retrieval benchmark and known-answer workflow cases; full model/inference benchmarks remain distinct. |

Reciprocal containment in the original hypothesis also describes gravity within
levity as matter and levity within gravity as energy, with yin/yang as a metaphor
for polarity and nested relationship. This repository uses that as a design
analogy only. Sound propagation is not itself gravitational attraction, but it
can be influenced by gravity through its medium. No anti-gravity or new physics
is assumed. The hypothesis concerning fundamental forces, consciousness and
dimensional emergence requires independent scientific formulation and testing.

The organizing idea is **law of relational sufficiency**: minimize redundant
representation subject to information fidelity, provenance, boundary integrity,
continuity and meaningful resolution. The goal is to reduce noise, not meaning
or expressive capacity. The Paleolithic/physics-engine analogy motivates reuse:
the same foundation can support progressively richer relations and capabilities
without requiring a new kernel for every application.

## Mathematical contract

For a lexical query with distinct meaningful terms Q, file-specific direct
matches D, contextual-only matches C and unmatched terms U form disjoint sets.
The candidate resolver computes

- G = (|D| + 0.35 × |C|) / |Q|
- L = |U| / |Q|
- relative weight W = G − L.

The 0.35 factor is an explicit, uncalibrated engineering choice so exact symbols
and file terms outweigh contextual affinity. This is a retrieval heuristic, not
a learned model or a validation of the ontological proposition. Excluded
contexts, surface boundaries and exact-mirror collapse are hard constraints, not
penalties that a high score can override. Operators can trace every returned
path and see matching, contextual and unmatched terms. Unknown and ambiguous
results are not converted into facts.

## Workflow: the information cycle

Source/mandate → decompile → context index → reconcile → hydrate scoped
relations → plan and authorize → execute → verify/evidence → seal continuity →
feedback and re-index. Keep the executable source in its existing path so
relative imports, user workflows and deployments are not broken. The logical
architecture is authoritative for navigation; the code and specifications remain
authoritative for implementation. The machine-readable workflow registry names
each stage's contexts, entry points and tests.

The precompiled index stores every Git-tracked file, a SHA-256 for original
files, explicit roles/surfaces, actual literal source links, direct test-import
links and source aliases. It excludes untracked personal files and private chat
history. Self-generated index views have no self-referential digest. Literal
references are static evidence only, not a complete dynamic dependency graph,
security policy or proof that every aspect of a file is tested.

## Validation and research agenda

1. **Coverage:** exactly one primary context per tracked file; every context is
   in at least one workflow; every declared entry point exists; all edges resolve.
2. **Lossless source trace:** preserve fingerprints, mirrors and divergent
   variants; do not silently merge contradictions.
3. **Retrieval:** test known-answer source routes, boundaries and aliases; compare
   against a pathname-only baseline. Measure one-time index size/build and
   repeated query latency separately.
4. **Continuity:** rebuild deterministically on repository changes, fail CI when
   index views drift. A future durable agent supervisor can consume this local
   index as bounded context, but the current index does not grant tool access,
   run a scheduler or autonomously ingest chat histories.
5. **Further research:** compare lexical/graph routing against embedding and
   hybrid retrieval on a consented, annotated corpus. Test recall, precision,
   latency, redundancy, provenance and fidelity before claiming an advantage.
   Electronic models, physics and subjective consciousness remain distinct.

## Upstream precedence

Relational direction is not interchangeable with temporal dependency. The separately authored strata and workflow prerequisite contracts, audited by [dependency reconciliation](dependency-reconciliation.md), keep source records and acceptance criteria upstream and receipts downstream. Feedback is explicitly a next-revision relation.
