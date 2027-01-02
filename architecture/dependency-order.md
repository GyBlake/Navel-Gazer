# Nexus dependency-first order (generated)

Functional context does not determine temporal precedence. The table lists literal module prerequisites before their consumers. Same-stratum modules are topologically ordered. Tests/build tools are downstream.

- **modules:** 169
- **observedModuleReferences:** 270
- **ordered:** 169
- **strata:** 8
- **workflows:** 5

| Sequence | Stratum | Module | Direct prerequisites |
|---:|---|---|---|
| 1 | P0_PRIMITIVES | [src/bootstrap.mjs](../src/bootstrap.mjs) | — |
| 2 | P0_PRIMITIVES | [src/capability.mjs](../src/capability.mjs) | — |
| 3 | P0_PRIMITIVES | [src/destiny-classification.mjs](../src/destiny-classification.mjs) | — |
| 4 | P0_PRIMITIVES | [src/entity.mjs](../src/entity.mjs) | — |
| 5 | P0_PRIMITIVES | [src/evidence.mjs](../src/evidence.mjs) | — |
| 6 | P0_PRIMITIVES | [src/extensions.mjs](../src/extensions.mjs) | — |
| 7 | P0_PRIMITIVES | [src/hardware.mjs](../src/hardware.mjs) | — |
| 8 | P0_PRIMITIVES | [src/interface.mjs](../src/interface.mjs) | — |
| 9 | P0_PRIMITIVES | [src/math/complex.mjs](../src/math/complex.mjs) | — |
| 10 | P0_PRIMITIVES | [src/math/linear-algebra.mjs](../src/math/linear-algebra.mjs) | — |
| 11 | P0_PRIMITIVES | [src/math/spectral.mjs](../src/math/spectral.mjs) | src/math/complex.mjs |
| 12 | P0_PRIMITIVES | [src/morphogenic-field.mjs](../src/morphogenic-field.mjs) | — |
| 13 | P0_PRIMITIVES | [src/observability.mjs](../src/observability.mjs) | — |
| 14 | P0_PRIMITIVES | [src/resource.mjs](../src/resource.mjs) | src/entity.mjs |
| 15 | P0_PRIMITIVES | [src/structure/weighted-graph.mjs](../src/structure/weighted-graph.mjs) | — |
| 16 | P0_PRIMITIVES | [src/veridex-media.mjs](../src/veridex-media.mjs) | — |
| 17 | P0_PRIMITIVES | [src/world-assets.mjs](../src/world-assets.mjs) | — |
| 18 | P0_PRIMITIVES | [src/world-assets/glb.mjs](../src/world-assets/glb.mjs) | — |
| 19 | P0_PRIMITIVES | [src/world-assets/manifest.mjs](../src/world-assets/manifest.mjs) | — |
| 20 | P0_PRIMITIVES | [website/src/world-assets.mjs](../website/src/world-assets.mjs) | — |
| 21 | P0_PRIMITIVES | [website/src/world-assets/glb.mjs](../website/src/world-assets/glb.mjs) | — |
| 22 | P1_RELATION_CONTRACTS | [src/authorization.mjs](../src/authorization.mjs) | — |
| 23 | P1_RELATION_CONTRACTS | [src/memory-lifecycle.mjs](../src/memory-lifecycle.mjs) | — |
| 24 | P1_RELATION_CONTRACTS | [src/provenance.mjs](../src/provenance.mjs) | src/evidence.mjs |
| 25 | P1_RELATION_CONTRACTS | [src/event.mjs](../src/event.mjs) | src/evidence.mjs, src/provenance.mjs |
| 26 | P1_RELATION_CONTRACTS | [src/relationship.mjs](../src/relationship.mjs) | — |
| 27 | P1_RELATION_CONTRACTS | [src/state.mjs](../src/state.mjs) | src/evidence.mjs |
| 28 | P2_RUNTIME_SERVICES | [app/world-runtime.mjs](../app/world-runtime.mjs) | — |
| 29 | P2_RUNTIME_SERVICES | [src/agent-lifecycle.mjs](../src/agent-lifecycle.mjs) | — |
| 30 | P2_RUNTIME_SERVICES | [src/agent.mjs](../src/agent.mjs) | — |
| 31 | P2_RUNTIME_SERVICES | [src/agentic-topology.mjs](../src/agentic-topology.mjs) | — |
| 32 | P2_RUNTIME_SERVICES | [src/angelic-gestation.mjs](../src/angelic-gestation.mjs) | src/morphogenic-field.mjs |
| 33 | P2_RUNTIME_SERVICES | [src/companion-domain.mjs](../src/companion-domain.mjs) | — |
| 34 | P2_RUNTIME_SERVICES | [src/companion-hydration.mjs](../src/companion-hydration.mjs) | — |
| 35 | P2_RUNTIME_SERVICES | [src/companion-relations.mjs](../src/companion-relations.mjs) | — |
| 36 | P2_RUNTIME_SERVICES | [src/companion-sandbox.mjs](../src/companion-sandbox.mjs) | — |
| 37 | P2_RUNTIME_SERVICES | [src/companion-simulation.mjs](../src/companion-simulation.mjs) | — |
| 38 | P2_RUNTIME_SERVICES | [src/context-index.mjs](../src/context-index.mjs) | — |
| 39 | P2_RUNTIME_SERVICES | [src/conversation-store.mjs](../src/conversation-store.mjs) | — |
| 40 | P2_RUNTIME_SERVICES | [src/dependency-order.mjs](../src/dependency-order.mjs) | — |
| 41 | P2_RUNTIME_SERVICES | [src/life-navigation.mjs](../src/life-navigation.mjs) | — |
| 42 | P2_RUNTIME_SERVICES | [src/mcp-execution-broker.mjs](../src/mcp-execution-broker.mjs) | src/event.mjs, src/evidence.mjs, src/provenance.mjs |
| 43 | P2_RUNTIME_SERVICES | [src/mcp-manager.mjs](../src/mcp-manager.mjs) | — |
| 44 | P2_RUNTIME_SERVICES | [src/memory.mjs](../src/memory.mjs) | — |
| 45 | P2_RUNTIME_SERVICES | [src/ontological-trace.mjs](../src/ontological-trace.mjs) | src/destiny-classification.mjs |
| 46 | P2_RUNTIME_SERVICES | [src/parallel-stack.mjs](../src/parallel-stack.mjs) | — |
| 47 | P2_RUNTIME_SERVICES | [src/persistence.mjs](../src/persistence.mjs) | — |
| 48 | P2_RUNTIME_SERVICES | [src/resource-health.mjs](../src/resource-health.mjs) | src/event.mjs, src/evidence.mjs, src/provenance.mjs |
| 49 | P2_RUNTIME_SERVICES | [src/runtime.mjs](../src/runtime.mjs) | src/authorization.mjs, src/capability.mjs, src/event.mjs, src/evidence.mjs, src/provenance.mjs |
| 50 | P2_RUNTIME_SERVICES | [src/session.mjs](../src/session.mjs) | src/conversation-store.mjs |
| 51 | P2_RUNTIME_SERVICES | [src/sync.mjs](../src/sync.mjs) | — |
| 52 | P2_RUNTIME_SERVICES | [src/tool-router.mjs](../src/tool-router.mjs) | src/event.mjs, src/evidence.mjs, src/provenance.mjs |
| 53 | P2_RUNTIME_SERVICES | [src/veridex.mjs](../src/veridex.mjs) | src/evidence.mjs, src/state.mjs |
| 54 | P2_RUNTIME_SERVICES | [src/world-assets/assemble.mjs](../src/world-assets/assemble.mjs) | src/world-assets/manifest.mjs |
| 55 | P2_RUNTIME_SERVICES | [src/world-assets/package.mjs](../src/world-assets/package.mjs) | src/world-assets/glb.mjs |
| 56 | P2_RUNTIME_SERVICES | [website/world-runtime.mjs](../website/world-runtime.mjs) | — |
| 57 | P3_DOMAIN_COMPOSITION | [app/world3d-graphics.mjs](../app/world3d-graphics.mjs) | — |
| 58 | P3_DOMAIN_COMPOSITION | [app/world3d-rings.mjs](../app/world3d-rings.mjs) | — |
| 59 | P3_DOMAIN_COMPOSITION | [app/world3d-runtime.mjs](../app/world3d-runtime.mjs) | app/world-runtime.mjs |
| 60 | P3_DOMAIN_COMPOSITION | [src/continuous-supervisor.mjs](../src/continuous-supervisor.mjs) | — |
| 61 | P3_DOMAIN_COMPOSITION | [src/destiny-companion.mjs](../src/destiny-companion.mjs) | src/angelic-gestation.mjs, src/destiny-classification.mjs, src/morphogenic-field.mjs, src/ontological-trace.mjs |
| 62 | P3_DOMAIN_COMPOSITION | [website/world3d-graphics.mjs](../website/world3d-graphics.mjs) | — |
| 63 | P3_DOMAIN_COMPOSITION | [website/world3d-rings.mjs](../website/world3d-rings.mjs) | — |
| 64 | P3_DOMAIN_COMPOSITION | [website/world3d-runtime.mjs](../website/world3d-runtime.mjs) | website/world-runtime.mjs |
| 65 | P4_ADAPTERS | [adapters/cinema-swarm/world-seed.mjs](../adapters/cinema-swarm/world-seed.mjs) | — |
| 66 | P4_ADAPTERS | [app/world3d-art.mjs](../app/world3d-art.mjs) | app/world3d-graphics.mjs |
| 67 | P4_ADAPTERS | [app/world3d-assets.mjs](../app/world3d-assets.mjs) | src/world-assets.mjs, src/world-assets/glb.mjs |
| 68 | P4_ADAPTERS | [app/world3d-companions.mjs](../app/world3d-companions.mjs) | — |
| 69 | P4_ADAPTERS | [app/world3d-domains.mjs](../app/world3d-domains.mjs) | — |
| 70 | P4_ADAPTERS | [app/world3d-environment.mjs](../app/world3d-environment.mjs) | app/world3d-art.mjs, app/world3d-graphics.mjs |
| 71 | P4_ADAPTERS | [app/world3d-expansion.mjs](../app/world3d-expansion.mjs) | app/world3d-graphics.mjs |
| 72 | P4_ADAPTERS | [app/world3d-private-companion.mjs](../app/world3d-private-companion.mjs) | src/world-assets/glb.mjs |
| 73 | P4_ADAPTERS | [app/world3d-shamayim.mjs](../app/world3d-shamayim.mjs) | app/world3d-expansion.mjs |
| 74 | P4_ADAPTERS | [src/cli-anything-bridge.mjs](../src/cli-anything-bridge.mjs) | — |
| 75 | P4_ADAPTERS | [src/filesystem.mjs](../src/filesystem.mjs) | src/capability.mjs, src/resource.mjs, src/runtime.mjs |
| 76 | P4_ADAPTERS | [src/http.mjs](../src/http.mjs) | — |
| 77 | P4_ADAPTERS | [src/ipc.mjs](../src/ipc.mjs) | — |
| 78 | P4_ADAPTERS | [src/ollama.mjs](../src/ollama.mjs) | — |
| 79 | P4_ADAPTERS | [src/veridex-preprocessors.mjs](../src/veridex-preprocessors.mjs) | — |
| 80 | P4_ADAPTERS | [src/veridex-analyzers.mjs](../src/veridex-analyzers.mjs) | src/veridex-preprocessors.mjs |
| 81 | P4_ADAPTERS | [src/veridex-receipt-handler.mjs](../src/veridex-receipt-handler.mjs) | src/veridex.mjs |
| 82 | P4_ADAPTERS | [website/world3d-art.mjs](../website/world3d-art.mjs) | website/world3d-graphics.mjs |
| 83 | P4_ADAPTERS | [website/world3d-assets.mjs](../website/world3d-assets.mjs) | website/src/world-assets.mjs, website/src/world-assets/glb.mjs |
| 84 | P4_ADAPTERS | [website/world3d-companions.mjs](../website/world3d-companions.mjs) | — |
| 85 | P4_ADAPTERS | [website/world3d-domains.mjs](../website/world3d-domains.mjs) | — |
| 86 | P4_ADAPTERS | [website/world3d-environment.mjs](../website/world3d-environment.mjs) | website/world3d-art.mjs, website/world3d-graphics.mjs |
| 87 | P4_ADAPTERS | [website/world3d-expansion.mjs](../website/world3d-expansion.mjs) | website/world3d-graphics.mjs |
| 88 | P4_ADAPTERS | [website/world3d-private-companion.mjs](../website/world3d-private-companion.mjs) | website/src/world-assets/glb.mjs |
| 89 | P4_ADAPTERS | [website/world3d-shamayim.mjs](../website/world3d-shamayim.mjs) | website/world3d-expansion.mjs |
| 90 | P5_COMPOSITION | [src/local-app-server.mjs](../src/local-app-server.mjs) | src/agent.mjs, src/conversation-store.mjs, src/life-navigation.mjs, src/mcp-execution-broker.mjs, src/mcp-manager.mjs, src/memory.mjs, src/ollama.mjs, src/session.mjs |
| 91 | P5_COMPOSITION | [src/system.mjs](../src/system.mjs) | src/bootstrap.mjs, src/event.mjs, src/extensions.mjs, src/observability.mjs, src/relationship.mjs, src/resource.mjs |
| 92 | P5_COMPOSITION | [src/reference.mjs](../src/reference.mjs) | src/authorization.mjs, src/capability.mjs, src/resource.mjs, src/runtime.mjs, src/system.mjs |
| 93 | P5_COMPOSITION | [src/index.mjs](../src/index.mjs) | src/agent.mjs, src/authorization.mjs, src/bootstrap.mjs, src/capability.mjs, src/cli-anything-bridge.mjs, src/context-index.mjs, src/continuous-supervisor.mjs, src/conversation-store.mjs, src/entity.mjs, src/event.mjs, src/evidence.mjs, src/extensions.mjs, src/filesystem.mjs, src/hardware.mjs, src/http.mjs, src/interface.mjs, src/ipc.mjs, src/local-app-server.mjs, src/math/complex.mjs, src/math/linear-algebra.mjs, src/math/spectral.mjs, src/memory.mjs, src/observability.mjs, src/ollama.mjs, src/persistence.mjs, src/provenance.mjs, src/reference.mjs, src/relationship.mjs, src/resource-health.mjs, src/resource.mjs, src/runtime.mjs, src/session.mjs, src/state.mjs, src/structure/weighted-graph.mjs, src/sync.mjs, src/system.mjs, src/tool-router.mjs, src/veridex.mjs |
| 94 | P5_COMPOSITION | [src/veridex-local-server.mjs](../src/veridex-local-server.mjs) | src/veridex-analyzers.mjs, src/veridex-media.mjs, src/veridex-receipt-handler.mjs |
| 95 | P6_ENTRYPOINTS | [api/veridex.mjs](../api/veridex.mjs) | src/veridex-receipt-handler.mjs |
| 96 | P6_ENTRYPOINTS | [app/app.mjs](../app/app.mjs) | — |
| 97 | P6_ENTRYPOINTS | [app/life.mjs](../app/life.mjs) | — |
| 98 | P6_ENTRYPOINTS | [app/world.mjs](../app/world.mjs) | app/world-runtime.mjs |
| 99 | P6_ENTRYPOINTS | [app/world3d.mjs](../app/world3d.mjs) | app/world-runtime.mjs, app/world3d-art.mjs, app/world3d-assets.mjs, app/world3d-companions.mjs, app/world3d-domains.mjs, app/world3d-environment.mjs, app/world3d-graphics.mjs, app/world3d-private-companion.mjs, app/world3d-rings.mjs, app/world3d-runtime.mjs, app/world3d-shamayim.mjs |
| 100 | P6_ENTRYPOINTS | [bin/nexus-cli-anything-bridge.mjs](../bin/nexus-cli-anything-bridge.mjs) | src/cli-anything-bridge.mjs |
| 101 | P6_ENTRYPOINTS | [bin/nexus-context.mjs](../bin/nexus-context.mjs) | src/context-index.mjs, src/dependency-order.mjs |
| 102 | P6_ENTRYPOINTS | [bin/nexus.mjs](../bin/nexus.mjs) | src/bootstrap.mjs, src/reference.mjs, src/relationship.mjs, src/state.mjs |
| 103 | P6_ENTRYPOINTS | [desktop/main.cjs](../desktop/main.cjs) | src/local-app-server.mjs |
| 104 | P6_ENTRYPOINTS | [veridex.mjs](../veridex.mjs) | src/veridex-media.mjs |
| 105 | P6_ENTRYPOINTS | [veridex/veridex.mjs](../veridex/veridex.mjs) | — |
| 106 | P6_ENTRYPOINTS | [website/world.mjs](../website/world.mjs) | website/world-runtime.mjs |
| 107 | P6_ENTRYPOINTS | [website/world3d.mjs](../website/world3d.mjs) | website/world-runtime.mjs, website/world3d-art.mjs, website/world3d-assets.mjs, website/world3d-companions.mjs, website/world3d-domains.mjs, website/world3d-environment.mjs, website/world3d-graphics.mjs, website/world3d-private-companion.mjs, website/world3d-rings.mjs, website/world3d-runtime.mjs, website/world3d-shamayim.mjs |
| 108 | P7_VERIFICATION_BUILD | [benchmarks/context-routing.mjs](../benchmarks/context-routing.mjs) | src/context-index.mjs |
| 109 | P7_VERIFICATION_BUILD | [benchmarks/math-baseline.mjs](../benchmarks/math-baseline.mjs) | src/math/linear-algebra.mjs, src/math/spectral.mjs, src/structure/weighted-graph.mjs |
| 110 | P7_VERIFICATION_BUILD | [benchmarks/runtime-baseline.mjs](../benchmarks/runtime-baseline.mjs) | src/authorization.mjs, src/provenance.mjs, src/state.mjs |
| 111 | P7_VERIFICATION_BUILD | [scripts/build-vercel-preview.mjs](../scripts/build-vercel-preview.mjs) | — |
| 112 | P7_VERIFICATION_BUILD | [scripts/compile-nexus-landmarks.mjs](../scripts/compile-nexus-landmarks.mjs) | app/world3d-graphics.mjs, src/world-assets/glb.mjs |
| 113 | P7_VERIFICATION_BUILD | [scripts/context-index.mjs](../scripts/context-index.mjs) | src/context-index.mjs, src/dependency-order.mjs |
| 114 | P7_VERIFICATION_BUILD | [scripts/sync-nexus-preview.mjs](../scripts/sync-nexus-preview.mjs) | — |
| 115 | P7_VERIFICATION_BUILD | [scripts/validate-world-assets.mjs](../scripts/validate-world-assets.mjs) | src/world-assets.mjs, src/world-assets/glb.mjs |
| 116 | P7_VERIFICATION_BUILD | [tests/agent-lifecycle.test.mjs](../tests/agent-lifecycle.test.mjs) | src/agent-lifecycle.mjs |
| 117 | P7_VERIFICATION_BUILD | [tests/agent.test.mjs](../tests/agent.test.mjs) | src/agent.mjs, src/ollama.mjs |
| 118 | P7_VERIFICATION_BUILD | [tests/agentic-topology.test.mjs](../tests/agentic-topology.test.mjs) | src/agentic-topology.mjs |
| 119 | P7_VERIFICATION_BUILD | [tests/angelic-gestation.test.mjs](../tests/angelic-gestation.test.mjs) | src/angelic-gestation.mjs |
| 120 | P7_VERIFICATION_BUILD | [tests/authorization-cache.test.mjs](../tests/authorization-cache.test.mjs) | src/authorization.mjs |
| 121 | P7_VERIFICATION_BUILD | [tests/bootstrap.test.mjs](../tests/bootstrap.test.mjs) | src/bootstrap.mjs |
| 122 | P7_VERIFICATION_BUILD | [tests/cinema-swarm-world-seed.test.mjs](../tests/cinema-swarm-world-seed.test.mjs) | adapters/cinema-swarm/world-seed.mjs |
| 123 | P7_VERIFICATION_BUILD | [tests/cli-anything-bridge.test.mjs](../tests/cli-anything-bridge.test.mjs) | src/cli-anything-bridge.mjs |
| 124 | P7_VERIFICATION_BUILD | [tests/companion-genesis.test.mjs](../tests/companion-genesis.test.mjs) | src/companion-domain.mjs, src/companion-hydration.mjs, src/companion-relations.mjs, src/companion-sandbox.mjs, src/companion-simulation.mjs |
| 125 | P7_VERIFICATION_BUILD | [tests/context-index.test.mjs](../tests/context-index.test.mjs) | src/context-index.mjs |
| 126 | P7_VERIFICATION_BUILD | [tests/continuous-supervisor.test.mjs](../tests/continuous-supervisor.test.mjs) | src/continuous-supervisor.mjs |
| 127 | P7_VERIFICATION_BUILD | [tests/conversation-store.test.mjs](../tests/conversation-store.test.mjs) | src/agent.mjs, src/conversation-store.mjs, src/session.mjs |
| 128 | P7_VERIFICATION_BUILD | [tests/dependency-order.test.mjs](../tests/dependency-order.test.mjs) | api/veridex.mjs, src/dependency-order.mjs, src/veridex-receipt-handler.mjs |
| 129 | P7_VERIFICATION_BUILD | [tests/destiny-companion.test.mjs](../tests/destiny-companion.test.mjs) | src/destiny-companion.mjs, src/ontological-trace.mjs |
| 130 | P7_VERIFICATION_BUILD | [tests/filesystem.test.mjs](../tests/filesystem.test.mjs) | src/authorization.mjs, src/event.mjs, src/filesystem.mjs |
| 131 | P7_VERIFICATION_BUILD | [tests/foundation.test.mjs](../tests/foundation.test.mjs) | src/authorization.mjs, src/capability.mjs, src/entity.mjs, src/event.mjs, src/evidence.mjs, src/extensions.mjs, src/interface.mjs, src/observability.mjs, src/persistence.mjs, src/provenance.mjs, src/resource.mjs, src/runtime.mjs, src/sync.mjs, src/system.mjs |
| 132 | P7_VERIFICATION_BUILD | [tests/hardware.test.mjs](../tests/hardware.test.mjs) | src/hardware.mjs |
| 133 | P7_VERIFICATION_BUILD | [tests/integration/core.test.mjs](../tests/integration/core.test.mjs) | src/evidence.mjs, src/index.mjs |
| 134 | P7_VERIFICATION_BUILD | [tests/life-navigation-api.test.mjs](../tests/life-navigation-api.test.mjs) | src/local-app-server.mjs |
| 135 | P7_VERIFICATION_BUILD | [tests/life-navigation.test.mjs](../tests/life-navigation.test.mjs) | src/life-navigation.mjs |
| 136 | P7_VERIFICATION_BUILD | [tests/local-app-server.test.mjs](../tests/local-app-server.test.mjs) | src/local-app-server.mjs |
| 137 | P7_VERIFICATION_BUILD | [tests/math-substrate.test.mjs](../tests/math-substrate.test.mjs) | src/math/complex.mjs, src/math/linear-algebra.mjs, src/math/spectral.mjs, src/structure/weighted-graph.mjs |
| 138 | P7_VERIFICATION_BUILD | [tests/mcp-execution-broker.test.mjs](../tests/mcp-execution-broker.test.mjs) | src/mcp-execution-broker.mjs |
| 139 | P7_VERIFICATION_BUILD | [tests/mcp-manager.test.mjs](../tests/mcp-manager.test.mjs) | src/mcp-manager.mjs |
| 140 | P7_VERIFICATION_BUILD | [tests/memory-lifecycle.test.mjs](../tests/memory-lifecycle.test.mjs) | src/memory-lifecycle.mjs |
| 141 | P7_VERIFICATION_BUILD | [tests/memory.test.mjs](../tests/memory.test.mjs) | src/memory.mjs |
| 142 | P7_VERIFICATION_BUILD | [tests/nexus-cinematic-estate.test.mjs](../tests/nexus-cinematic-estate.test.mjs) | app/world3d-art.mjs, app/world3d-graphics.mjs, app/world3d-private-companion.mjs, app/world3d-runtime.mjs, src/world-assets.mjs, src/world-assets/glb.mjs, src/world-assets/manifest.mjs |
| 143 | P7_VERIFICATION_BUILD | [tests/parallel-stack.test.mjs](../tests/parallel-stack.test.mjs) | src/parallel-stack.mjs |
| 144 | P7_VERIFICATION_BUILD | [tests/preview-build.test.mjs](../tests/preview-build.test.mjs) | scripts/build-vercel-preview.mjs |
| 145 | P7_VERIFICATION_BUILD | [tests/public-boundary.test.mjs](../tests/public-boundary.test.mjs) | — |
| 146 | P7_VERIFICATION_BUILD | [tests/reference.test.mjs](../tests/reference.test.mjs) | src/reference.mjs |
| 147 | P7_VERIFICATION_BUILD | [tests/relationship.test.mjs](../tests/relationship.test.mjs) | src/relationship.mjs |
| 148 | P7_VERIFICATION_BUILD | [tests/resource-health.test.mjs](../tests/resource-health.test.mjs) | src/event.mjs, src/resource-health.mjs, src/resource.mjs |
| 149 | P7_VERIFICATION_BUILD | [tests/runtime-invariants.test.mjs](../tests/runtime-invariants.test.mjs) | src/provenance.mjs |
| 150 | P7_VERIFICATION_BUILD | [tests/session.test.mjs](../tests/session.test.mjs) | src/agent.mjs, src/memory.mjs, src/session.mjs |
| 151 | P7_VERIFICATION_BUILD | [tests/state.test.mjs](../tests/state.test.mjs) | src/evidence.mjs, src/state.mjs |
| 152 | P7_VERIFICATION_BUILD | [tests/tool-router.test.mjs](../tests/tool-router.test.mjs) | src/authorization.mjs, src/capability.mjs, src/event.mjs, src/runtime.mjs, src/tool-router.mjs |
| 153 | P7_VERIFICATION_BUILD | [tests/transport.test.mjs](../tests/transport.test.mjs) | src/http.mjs, src/ipc.mjs, src/system.mjs |
| 154 | P7_VERIFICATION_BUILD | [tests/veridex-analyzers.test.mjs](../tests/veridex-analyzers.test.mjs) | src/veridex-analyzers.mjs, src/veridex-preprocessors.mjs |
| 155 | P7_VERIFICATION_BUILD | [tests/veridex-api.test.mjs](../tests/veridex-api.test.mjs) | api/veridex.mjs |
| 156 | P7_VERIFICATION_BUILD | [tests/veridex-local-server.test.mjs](../tests/veridex-local-server.test.mjs) | src/veridex-local-server.mjs |
| 157 | P7_VERIFICATION_BUILD | [tests/veridex-media.test.mjs](../tests/veridex-media.test.mjs) | src/veridex-media.mjs |
| 158 | P7_VERIFICATION_BUILD | [tests/veridex-ui.test.mjs](../tests/veridex-ui.test.mjs) | — |
| 159 | P7_VERIFICATION_BUILD | [tests/veridex.test.mjs](../tests/veridex.test.mjs) | src/evidence.mjs, src/state.mjs, src/veridex.mjs |
| 160 | P7_VERIFICATION_BUILD | [tests/world-asset-estate.test.mjs](../tests/world-asset-estate.test.mjs) | src/world-assets.mjs |
| 161 | P7_VERIFICATION_BUILD | [tests/world-asset-package.test.mjs](../tests/world-asset-package.test.mjs) | src/world-assets/assemble.mjs, src/world-assets/package.mjs |
| 162 | P7_VERIFICATION_BUILD | [tests/world-assets.test.mjs](../tests/world-assets.test.mjs) | src/world-assets/assemble.mjs, src/world-assets/glb.mjs, src/world-assets/manifest.mjs |
| 163 | P7_VERIFICATION_BUILD | [tests/world-preview.test.mjs](../tests/world-preview.test.mjs) | — |
| 164 | P7_VERIFICATION_BUILD | [tests/world-runtime.test.mjs](../tests/world-runtime.test.mjs) | app/world-runtime.mjs |
| 165 | P7_VERIFICATION_BUILD | [tests/world3d-cinemaswarm-launch.test.mjs](../tests/world3d-cinemaswarm-launch.test.mjs) | app/world3d-runtime.mjs |
| 166 | P7_VERIFICATION_BUILD | [tests/world3d-companion-phase3.test.mjs](../tests/world3d-companion-phase3.test.mjs) | app/world3d-companions.mjs, app/world3d-graphics.mjs, app/world3d-private-companion.mjs |
| 167 | P7_VERIFICATION_BUILD | [tests/world3d-graphics.test.mjs](../tests/world3d-graphics.test.mjs) | app/world-runtime.mjs, app/world3d-assets.mjs, app/world3d-companions.mjs, app/world3d-environment.mjs, app/world3d-graphics.mjs |
| 168 | P7_VERIFICATION_BUILD | [tests/world3d-rings.test.mjs](../tests/world3d-rings.test.mjs) | app/world3d-rings.mjs, app/world3d-runtime.mjs |
| 169 | P7_VERIFICATION_BUILD | [tests/world3d-runtime.test.mjs](../tests/world3d-runtime.test.mjs) | — |

## context-gestation

| Stage | Required earlier stage | Produces |
|---|---|---|
| SOURCE | — | Mandate, source and acceptance constraints |
| SEED_CRITERIA | SOURCE | Evidence shape, policy and acceptance rules |
| DECOMPILE | SEED_CRITERIA | Source symbols and direct references |
| INDEX | DECOMPILE | Canonical context map and fingerprints |
| RECONCILE | INDEX | Dependency-ordered plan and reconciled source lineage |
| HYDRATE | RECONCILE | Bounded accepted context |
| PLAN_AUTHORIZE | HYDRATE | Objective and execution-time authorization |
| EXECUTE | PLAN_AUTHORIZE | Authorized outcome |
| VERIFY | EXECUTE | Independent evidence and validation |
| SEAL_FEEDBACK | VERIFY | Accepted checkpoint and next revision input |

Feedback: SEAL_FEEDBACK → SOURCE (next-revision)

## agent-lifecycle

| Stage | Required earlier stage | Produces |
|---|---|---|
| SOURCE_AUTHORITY | — | Host mandate and evidence/approval contract |
| GENESIS | SOURCE_AUTHORITY | Identity, archetype and source lineage |
| INSTANTIATE | GENESIS | Layered agent identity and accepted checkpoint |
| HYDRATE | INSTANTIATE | Scoped state, event and objective context |
| AUTHORIZE | HYDRATE | Current host authorization and scope |
| PROPOSE | AUTHORIZE | Bounded proposal (not action execution) |
| VERIFY | PROPOSE | Evidence and outcome classification |
| CHECKPOINT | VERIFY | Accepted checkpoint and next event cursor |

Feedback: CHECKPOINT → SOURCE_AUTHORITY (next-revision)

## world-to-studio

| Stage | Required earlier stage | Produces |
|---|---|---|
| SOURCE_AUTHORITY | — | Mandate, canon and authorized destination constraints |
| IDENTITY_LINEAGE | SOURCE_AUTHORITY | Stable world and character identities, provenance |
| CONTRACTS | IDENTITY_LINEAGE | World genome, asset and seed schemas, QA criteria |
| ASSEMBLE | CONTRACTS | Validated scene asset plan |
| INHABIT | ASSEMBLE | Navigable instantiated world and local avatar |
| VERIFY | INHABIT | Receipt and reviewed seed acceptance |
| HANDOFF | VERIFY | Explicit destination and versioned seed envelope |
| PERSIST | HANDOFF | Accepted handoff evidence and lineage |

Feedback: PERSIST → SOURCE_AUTHORITY (next-revision)

## evidence-lineage

| Stage | Required earlier stage | Produces |
|---|---|---|
| SOURCE_METHOD | — | Source scope, evidence envelope and verification criteria |
| INGEST | SOURCE_METHOD | Fingerprint and bounded evidence input |
| ANALYZE | INGEST | Provenanced observations; no implicit PASS |
| VERIFY | ANALYZE | Independent verdict and receipt |
| SEAL | VERIFY | Durable accepted evidence lineage |

Feedback: SEAL → SOURCE_METHOD (next-revision)

## release

| Stage | Required earlier stage | Produces |
|---|---|---|
| ORIENT | — | Canonical source, scope and release mandate |
| DEPENDENCY_GATE | ORIENT | Prerequisites and acceptance criteria established |
| IMPLEMENT | DEPENDENCY_GATE | Dependency-ordered integrated candidate |
| VERIFY | IMPLEMENT | Test, build and QA results |
| REVIEW_RELEASE | VERIFY | Review and separately authorized release |

Feedback: REVIEW_RELEASE → ORIENT (next-revision)
