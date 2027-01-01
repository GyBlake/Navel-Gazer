# Shamayim Harbor Visual Upgrade

## Purpose

Shamayim Harbor is the first visual benchmark scene for Nexus. It translates the supplied visual references into a navigable browser environment rather than a static illustration.

## Visual canon

- **Companion creature:** luminous blue/cyan crystalline dolphin, gold filigree seams, articulated tail and fins, expressive eyes, drifting light motes.
- **Environment:** moonlit Caribbean harbor, warm limestone and pale stone architecture, palm-lined waterfront, yachts and piers, turquoise reflective water, lantern pools, layered skyline.
- **Avatar direction:** natural skin and proportions, long loc-inspired hair silhouette, gold accents and layered adornment. The current browser avatar remains a procedural proxy, not a production character model.

## Implemented scene

- Dedicated procedural environment module: `app/world3d-shamayim.mjs`.
- The Commons domain loads Shamayim Harbor; the Nexus return gate remains available.
- Animated water shader with layered wave motion, Fresnel-like highlights and specular glints.
- Moon, halo, star field, warm city windows, palace arcade, piers, boats, palms, lanterns and reflected-light columns.
- Procedural crystalline dolphin with separate fins and tail, gold seam details and ambient motes.
- Time-based animation hook integrated into the existing render loop.
- Browser avatar silhouette gains loc-inspired locks, bead accents, sash and necklace details.
- Existing avatar controls, domain atlas, seed export and Siren permission demo remain in place.

## Rendering and performance

The renderer uses Three.js 0.180.0, ACES filmic tone mapping, sRGB output, capped device pixel ratio, shadow maps and physically based materials. The scene is procedural and dependency-light: it does not yet require downloadable GLB assets.

The water and environment are intentionally scalable. Future quality tiers should control shadow resolution, pixel ratio, water shader complexity, particle counts, reflection quality and LOD.

## Production pipeline target

1. Preserve each world seed's stable ID, domain, revision and provenance.
2. Generate or commission canonical character, creature, architecture, terrain, prop and texture assets.
3. Convert accepted assets to optimized GLB/glTF with explicit scale, rig, material and license metadata.
4. Assemble the scene from a manifest rather than hard-coding every asset into the renderer.
5. Run visual continuity, asset provenance, accessibility and performance checks.
6. Import the reviewed world package into the persistent Nexus world registry and CinemaSwarm estate.

## Not yet implemented

- Production-quality authored GLB character and dolphin rigs.
- Facial animation, lip sync and full skeletal locomotion.
- Real-time ray-traced/global illumination or path-traced reflections.
- Jolt physics, Recast navigation, terrain streaming or multiplayer.
- CinemaSwarm live world-package importer and persistent asset registry.
- Durable cross-device avatar/agent identity and server-side authorization.

## Verification

The browser module is syntax-checked by CI. A successful syntax check does not replace visual testing on target devices. Validate WebGL startup, frame rate, mobile fallback, water shader behavior, scene transitions and avatar controls in a real browser before calling this production-ready.

## Graphics acceptance rubric (manifest revision 3)

The seven requested graphics criteria are now first-class scene acceptance criteria in `worlds/shamayim-harbor/world.manifest.json`. The manifest records implementation state, technique and relevant quality budget so downstream CinemaSwarm packaging and visual QA can inspect the same rubric.

| Criterion | Current implementation | Acceptance caveat |
|---|---|---|
| Procedural instancing | 160 crystalline motes use `THREE.InstancedMesh` | Verify draw-call reduction and frame pacing in browser telemetry |
| Emissive bloom | `UnrealBloomPass`, strength 0.82, radius 0.62, threshold 0.72 | Tune highlight clipping and mobile cost on target displays |
| Volumetric light | Animated radial shader light shafts | Deliberate approximation, not full participating-media volumetric fog |
| Color grading | ACES filmic tone mapping plus saturation/contrast/tint shader pass | Validate skin, limestone and turquoise water under the grade |
| PBR textures | Procedural albedo, roughness and bump maps on limestone and wood | Generated tiling maps are a baseline; replace with authored texture sets as assets are approved |
| Clear coat | MeshPhysicalMaterial clearcoat on gold, water, crystal and selected surfaces | Inspect energy response and roughness at grazing angles |
| Planar reflection | `THREE.Reflector` water plane at 512×512 | A bounded planar reflection, not ray tracing; verify artifacts and mobile GPU cost |

### Quality-tier behavior and performance gates

- Desktop target: full bloom, 512px planar reflection, procedural PBR maps, high-detail instancing and shadow maps.
- Constrained/mobile target: cap device pixel ratio at 1.1 on compact/low-core devices, reduce bloom strength, use 256px planar reflection targets on narrow screens, and reduce shadow maps to 1024px. Runtime frame-time-based reflection shutdown remains a follow-up; telemetry must be measured before claiming the 33.3ms budget is met.
- PASS/FAIL/UNMEASURED remains mandatory for draw calls, triangles, texture bytes and frame time. Visual claims remain UNMEASURED until a real browser capture and device test are recorded.
- Clearcoat and PBR shading are material features, not proof of authored texture fidelity. The harbor remains procedural geometry until licensed GLB assets with provenance receipts are supplied.

The renderer's post stack and reflection pass are runtime integrations. CI can verify source syntax and manifest coverage, but cannot prove the visual result, GPU stability or frame rate on a user's device.


## Atmospheric and world-generation systems integration (2026-12-28)

The Harbor expansion module is loaded by `app/world3d-shamayim.mjs` during the Commons scene build and its update function is driven by the existing animation loop.

| Requested system | Build integration | Runtime qualification |
|---|---|---|
| PBR materials | Physical limestone, wood, gold, crystal and water materials with procedural surface maps | Existing material pipeline retained |
| Ridged fractal terrain | Deterministic five-octave ridged height field | Bounded mesh resolution by quality tier |
| Procedural foliage | Instanced palm trunks and fronds | Instance counts reduced on compact devices |
| Particle simulation | Deterministic buoyant mote field with per-frame updates | 420 compact / 1,100 desktop particles |
| Procedural city | Seeded skyline blocks, varied roofs and emissive windows | 28 compact / 52 desktop blocks |
| Screen-space reflections | Three.js SSR post-processing pass, enabled in Shamayim Harbor on desktop | Half-resolution on compact devices and disabled there; existing planar water reflector remains |
| Ocean wave spectrum | Five directional wave components in a time-driven vertex shader | Mesh tessellation scales with device tier |
| Raymarched vapor | 12-step procedural density integration | Approximation, not a physically calibrated participating-media solver |
| Volumetric clouds | 12-step density integration on a cloud shell | Approximation; visual quality and GPU cost require browser QA |
| God rays | Animated density-modulated light shafts | Screen-space/analytic approximation |
| Anamorphic | Additive horizontal lens streaks with animated intensity | Decorative lens effect, not optical camera simulation |

### Verification boundary

Source integration and CI syntax/tests are the first gate. SSR and volumetric appearance, shader compatibility, GPU memory, and sustained frame time remain browser/device QA items. No production deployment or visual acceptance is implied by source integration alone.

## Nexus whole-map semantic landmark pass

The 3D runtime now routes the seven non-Harbor semantic domains through a shared authored landmark module rather than repeating generic octahedron props and a single cylinder. Agora, Forge, Market, Archive, Athenaeum, Observatory, and Workshop each receive a distinct central architectural instrument and domain title/subtitle. Nexus Gate remains the shared coordinate and return point; Commons continues to host the separate Shamayim Harbor environment.

The same landmark module is mirrored into the website preview and covered by a source-level test that checks module parity and runtime wiring. This is a first authored-geometry pass, not a claim that every domain is production-complete: licensed GLB asset integration, detailed district dressing, avatar/character fidelity, full navigation/physics/multiplayer, and real-device visual/performance QA remain open acceptance work.
