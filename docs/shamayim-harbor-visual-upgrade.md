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
