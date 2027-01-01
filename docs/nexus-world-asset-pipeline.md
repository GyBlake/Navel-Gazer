# Nexus World Asset Pipeline v1

## Canonical package contract

Each world owns an asset estate under `assets/worlds/<worldId>/`. Its `manifest.json` is the assembly source of truth. The schema is `nexus.world-assets.v1`.

- Units: meters.
- Coordinates: right-handed, Y-up.
- Formats: glTF 2.0 JSON (`.gltf`) or binary GLB 2.0 (`.glb`).
- Every asset has a stable ID, kind, local URI, transform, triangle/texture budgets, explicit license, source/author/attribution and SHA-256 provenance.
- Remote URLs, path traversal, unapproved/unspecified licenses, duplicate IDs, malformed transforms and missing provenance are rejected.
- The browser verifies the asset SHA-256 before GLTFLoader parses it.
- The browser loader mounts the validated plan in deterministic order. A world with no authored GLB assets remains valid and uses its procedural fallback.

## Shamayim Harbor estate

`assets/worlds/shamayim-harbor/manifest.json` establishes the initial estate and visual canon. It intentionally contains zero GLB assets today. This is an honest manifest-first integration state, not a claim that production character or dolphin models have been authored.

The procedural harbor remains the immediate fallback. As canonical GLB assets are approved, register them in this manifest and place their bytes inside the world estate. Recommended first authored assets: crystalline dolphin rig, player character rig, palace/harbor modular kit, palms, vessels and lantern props.

## Build-time validation

Run:

```sh
npm run validate:world-assets
```

The validator checks manifest structure, safe in-estate paths, file presence, SHA-256, GLB 2.0 headers, glTF external buffer/image dependencies and configured triangle/texture/count budgets. The CI workflow runs this for the Shamayim Harbor manifest.

## Browser assembly and telemetry

The Commons world mounts its manifest after the procedural environment is created. The loader verifies hashes and imports GLB/glTF scenes through Three.js GLTFLoader. Failed or unavailable assets leave the procedural scene intact and publish `window.nexusWorldAssetQA` with the failure and fallback state.

The renderer publishes `window.nexusRenderQA` per approximately two-second observation window with unrounded FPS, p95 frame interval, peak draw calls, triangles and texture counts, pixel ratio and world ID. These are runtime observations, not automated visual acceptance or proof of a target frame-rate on untested devices.

## CinemaSwarm handoff

Navel-Gazer continues to export the stable world-seed envelope. CinemaSwarm consumes that seed as production context. This asset manifest is the separate, versioned visual-estate contract; it can be attached to a CinemaSwarm world package without conflating story metadata with binary asset provenance. A live bidirectional import/export service and CinemaSwarm-generated GLB publication are not implemented in this milestone.

## Quality gates before production

1. Model scale, origin, rig and animation validation.
2. License compatibility and source attribution review.
3. SHA-256 and dependency integrity.
4. Triangle, texture, material and asset-count budgets.
5. LOD and texture-compression profiles for target hardware.
6. Visual continuity review against the Shamayim Harbor canon.
7. Browser WebGL smoke test on desktop and mobile, then frame-time profiling.
8. Approved package revision linked to its CinemaSwarm world ID and provenance record.

No GLB asset is certified until it exists in the repository, is hashed and passes these checks.
