# Nexus World Asset Pipeline

## Scope and current state

This milestone adds a versioned world-manifest contract, a GLB 2.0 container inspector, a deterministic scene-assembly adapter, and machine-checkable performance budgets. Shamayim Harbor remains the visual benchmark: moonlit Caribbean lagoon, turquoise layered water, warm limestone architecture, gold accents, waterfront palms and the cyan crystalline dolphin with gold filigree.

The checked-in Harbor manifest currently uses explicit procedural factories for all five scene placements. There are no production GLB binaries or cleared authored-model licenses in this branch yet, so the manifest does not claim those assets exist. A procedural factory is an explicit occupied scene slot, not a missing avatar or prop placeholder.

## Canonical asset conventions

- Stable IDs, immutable world identity, positive manifest revision.
- GLB 2.0 is the preferred delivery format; glTF 2.0 is allowed when package-relative dependencies are bundled and audited.
- Meter units and right-handed, Y-up coordinates; transforms always specify position, rotation and scale.
- Package-relative or HTTPS URIs only. Production records include SHA-256, SPDX license, source, creator and ISO creation timestamp.
- GLB files must have a valid v2 header, exact byte length and a bounded JSON chunk. External buffer URIs are rejected by the GLB inspector.
- Rig, animation, material, texture and triangle metadata should be added as authored assets are onboarded. Never infer a license from a download location.

## Manifest and assembly

worlds/shamayim-harbor/world.manifest.json is the source of truth for scene placements, transforms, quality budgets and provenance. src/world-assets/manifest.mjs validates identifiers, references, transforms, provenance and license metadata. src/world-assets/assemble.mjs resolves each placement through an asset loader or explicit procedural factory, applies transforms and attaches the result to an injected scene. If an authored asset fails to load, a procedural fallback is used only when the placement declares one; otherwise assembly fails loudly.

The adapter is renderer-agnostic. A Three.js integration can provide GLTFLoader.loadAsync as loadAsset and a factory registry for procedural entries. This keeps the contract testable in Node and avoids coupling it to a CDN import or browser global.

## CinemaSwarm handoff

The existing adapters/cinema-swarm/world-seed.mjs remains the portable seed envelope. The world manifest is the scene-package layer; a CinemaSwarm world seed supplies world identity, revision, characters, scenes and provenance. The current UI still exports its existing world seed JSON. A live import endpoint or durable cross-repository package registry is not present, so this milestone does not claim a direct CinemaSwarm import. The manifest and adapter are ready for a later package-reference field in that handoff.

## Visual and performance QA

The performance evaluator reports PASS, FAIL or UNMEASURED for draw calls, triangles, texture bytes and frame time against manifest budgets. Missing telemetry is UNMEASURED, never silently treated as passing. Visual QA remains a manual browser gate: inspect harbor composition, silhouette continuity, water shader, material response, portal travel, player controls, mobile fallback and frame pacing. No visual or browser verification is claimed by these repository tests.

## Commands and next gate

Run npm test on Node 24 or newer. Tests cover manifest rejection paths, GLB structure, no-empty-slot assembly and performance status classification.

Next production gate:
1. Produce and clear canonical GLB character, dolphin and architecture assets with recorded source and SPDX terms.
2. Add SHA-256 and rig, material and animation metadata to the manifest.
3. Wire the adapter to Three.js GLTFLoader and replace procedural placements incrementally, preserving explicit fallback factories.
4. Add browser telemetry capture and visual regression screenshots on desktop and mobile.
5. Extend the CinemaSwarm package handoff to reference the validated manifest and asset hashes.
