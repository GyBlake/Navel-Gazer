# Architecture

For the source-oriented repository navigation, complete file index, geometry mold and workflow stages, see [Nexus context architecture](../architecture/README.md). The [Relational Hydrodynamics contract](relational-hydrodynamics.md) explains the engineering translation and hypotheses.

For dependency-first sequencing (as distinct from functional categories), see [Upstream reconciliation](dependency-reconciliation.md) and the [generated order](../architecture/dependency-order.md).

## Layers

| Layer | Implementation | Purpose |
|---|---|---|
| Platform / boot | src/bootstrap.mjs | Explicit machine/execution lifecycle |
| State | src/state.mjs | Evidence-gated state promotion |
| Entity | src/entity.mjs | Addressable identity |
| Resource | src/resource.mjs | Typed addressable resources and policy metadata |
| Interface | src/interface.mjs | Explicit capability-bearing boundaries |
| Capability | src/capability.mjs | Named operations and resource scope |
| Relationship | src/relationship.mjs | Connection, authorization, synchronization, integration lifecycle |
| Evidence | src/evidence.mjs | Structured observation records |
| Provenance | src/provenance.mjs | Lineage of evidence and derived records |
| Event | src/event.mjs | Observation/change records |
| Authorization | src/authorization.mjs | Explicit allow/deny policy |
| Runtime | src/runtime.mjs | Authorization-gated work execution and result events |
| Synchronization | src/sync.mjs | State comparison and explicit conflict reporting |
| Persistence | src/persistence.mjs | Snapshot serialization/recovery boundary |
| Extensions | src/extensions.mjs | Optional capability additions outside the core |
| Observability | src/observability.mjs | In-process structured telemetry |
| Mathematical substrate | src/math/* | Finite-checked numerical primitives and spectral reference transforms |
| Structural graph | src/structure/weighted-graph.mjs | Immutable weighted graph and deterministic shortest-path routing |
| HTTP transport | src/http.mjs | Optional read-only HTTP API adapter |
| IPC transport | src/ipc.mjs | Optional message-channel adapter |
| CLI-Anything bridge | src/cli-anything-bridge.mjs | Host-configured software harnesses exposed through governed MCP |
| System | src/system.mjs | Composition root for the public primitives |
| Morphogenic field | src/morphogenic-field.mjs | Archetypal scaffold and ordered identity-layer dependencies |
| Angelic gestation | src/angelic-gestation.mjs | Identity layering plus separate evidence-gated lifecycle phases |
| Ontological trace | src/ontological-trace.mjs | Versioned identity ontology and append-only transition lineage |
| Destiny companion | src/destiny-companion.mjs | Composition of identity, trace, host-verified runtime evidence, and gestation |
| Continuous supervisor | src/continuous-supervisor.mjs | Local persisted proposal cycles; host scheduling and governed action execution remain follow-on integration |

## Companion composition

Destiny's companion composition is an application/domain layer over neutral Nexus primitives. A Seraphim morphogenic field defines the scaffold; gestation instantiates identity content into ordered layers; individuation integrates those layers. Lifecycle phases and identity layers are independent dimensions. It does not turn Kemetic divine figures into kernel modules. The named correspondences are documented in [Destiny Ontology](destiny-ontology.md). Runtime evidence enters through host-owned verification; model output alone cannot satisfy gestation gates.

## Semantic and simulation contracts

| Contract | Location | Purpose |
|---|---|---|
| Semantic Space Language | docs/semantic-space-language.md; specs/semantic-space-envelope.v1.schema.json | Typed generator-to-generator communication, provenance, constraints, loss reporting |
| World Genome | docs/world-genome.md; specs/world-genome.v1.schema.json | Versioned mathematical firmware and multiscale simulation specification |
| Dynamic Kymatic Layer | docs/dynamic-kymatic-layer.md | Oscillatory fields and vibration-driven pattern formation |
| CinemaSwarm adapter | adapters/cinema-swarm/world-seed.mjs | Versioned JSON handoff envelope; serialization is not live API execution |

SSL is the inter-generator protocol; EVS is the representational/cartographic environment; the World Genome is the declarative mathematical specification; the runtime executes it. Domain generators retain their own validators and evidence requirements. Do not collapse distinct physical mechanisms merely because they share mathematical vocabulary.

## Boot lifecycle

PLATFORM → INITIALIZE → FIRMWARE → BOOT → KERNEL → INTERFACES → RESOURCES → RUNTIME → EXTENSIONS → APPLICATIONS → STATE_EVENTS → SHUTDOWN

## Relationship lifecycle

DISCOVERING → IDENTIFIED → CONNECTED → HANDSHAKEN → AUTHENTICATED → AUTHORIZED → ESTABLISHED → NEGOTIATING → ACTIVE → SYNCHRONIZING → SYNCHRONIZED → EXCHANGING → RECONCILING → INTEGRATED

Teardown: ACTIVE / INTEGRATED → TEARING_DOWN → DISCONNECTED

Connection does not imply authorization. Authentication establishes identity evidence. Authorization establishes permitted operations. Synchronization does not imply semantic equivalence. Exchange does not imply ownership. Integration is optional.

## Event/state contract

Events record observations or changes. State represents accepted current information. An event therefore does not automatically authorize a state transition. State promotion requires evidence.

## Resource and interface contract

Resources are addressable typed objects. Interfaces are explicit boundaries owned by an entity and may expose named capabilities. Domain-specific protocols remain outside the core.

## Synchronization contract

The sync module compares two state objects and returns SYNCHRONIZED, RECONCILED, or CONFLICT. The default resolver never silently selects a winner.

## Persistence contract

Snapshots are JSON-serializable records with schema versioning. File persistence is an adapter boundary, not a database engine.

## Hardware grounding

| Function | Hardware / OS grounding |
|---|---|
| Compute | CPU / SoC |
| Persistent initialization data | firmware storage |
| Hardware initialization | BIOS / UEFI |
| Boot transition | EFI boot manager / boot program |
| Execution management | kernel |
| State transport | system interconnect / bus |
| Durable storage | SSD / filesystem |
| Local I/O | device/controller interfaces |
| Active work | process/runtime |
| Added capability | driver/module/plugin |

The neutral core describes these substrates; it does not simulate a motherboard or replace an operating system.

See [Mathematical Substrate](mathematical-substrate.md), [Semantic Space Language](semantic-space-language.md), [World Genome](world-genome.md), [Benchmark Reference Metrics](benchmark-reference-metrics.md), [Angelic Gestation](angelic-gestation.md), [Destiny Ontology](destiny-ontology.md), and [Continuous Agent Runtime](continuous-agent-runtime.md).
