# Nexus: source-oriented context architecture

**Logical origin: NEXUS:0000.** The repository is a set of bounded, related
contexts, not an unstructured pile of files. This architecture translates the
complete [Relational Hydrodynamics proposition](../docs/relational-hydrodynamics.md)
into a deterministic index and an operational workflow map.

```mermaid
flowchart LR
 A[Source / mandate] --> B[Decompile]
 B --> C[Context index / mold]
 C --> D[Reconcile and hydrate]
 D --> E[Plan / authorize]
 E --> F[Execute]
 F --> G[Verify]
 G --> H[Seal lineage]
 H --> C
```

## The forest and the trees

- **[Context and workflow registry](contexts.json):** human-authored rules,
  contexts, roles, entry points, and ordered workflow stages.
- **[Complete file map](file-map.md):** every tracked file, source alias and role.
- **[Machine-readable index](context-index.json):** fingerprints, symbols,
  lexical postings, literal dependency references and test-import relations.
- **[Dependency-first order](dependency-order.md):** actual prerequisites, strata and each workflow’s required earlier artifacts.
- **[Dependency reconciliation](../docs/dependency-reconciliation.md):** distinguish foundational records from downstream outputs and transport facades.
- **[Geometric mold](mold.dot):** machine-derived context clusters and counts of
  observed cross-context references. Render with Graphviz if desired.
- **[Runtime architecture](../docs/architecture.md):** existing component-level
  contracts with implementation boundaries.

The index is compiled once, not reconstructed from the source tree for every
query. A file is indexed under exactly one primary context but may participate
in many workflows. Mirror aliases remain traceable. A mirrored public asset does
not acquire local runtime authority. Generated maps are not source definitions.

## Navigate a task

```sh
npm run context:query -- "world asset integrity glb" --workflow world-to-studio --limit 5
npm run context:query -- --path src/continuous-supervisor.mjs
npm run context:query -- --workflows
npm run context:query -- --dependencies src/local-app-server.mjs
npm run context:query -- --route tests/world3d-rings.test.mjs app/world3d-rings.mjs --observed-only
npm run context:query -- --route src/continuous-supervisor.mjs NEXUS:0000
npm run context:query -- "agent memory hydration" --role implementation
npm run context:query -- "agent memory hydration" --exclude delivery
npm run context:index
npm run context:check
npm run bench:context
```

First resolve the requested task to its workflow and relevant context. Follow
exact source references and tests instead of treating the returned weight as
authority. Keep implementation, contract, historical evidence, and review or
production status distinct. Only the user and host policy authorize actions.

## Maintain continuity

When adding or moving a file, update the policy if its path is not covered, then
stage the real source edits, run npm run context:index, stage the five
generated views, run tests and npm run context:check. The generator uses
Git-tracked files, never an arbitrary workspace scan. CI rejects missing,
duplicate, unclassified or stale index coverage. The fixed generated views are
the only files exempt from self-fingerprinting. No private history is added.

The logical map complements the current physical directory organization; imports
and entry points stay stable. It does not imply release completion or certify
the speculative physical theory.
