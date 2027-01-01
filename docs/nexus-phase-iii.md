# Nexus Phase III — cinematic embodiment checkpoint

## Shared implementation
- Browser-local, self-contained GLB import: existing 20 MiB / 150,000 triangle limit; inspect the imported skinned mesh count, animation clips and exposed morphs. User can play named gestures; one-shot clips return to Idle, with Walk selected during movement if supplied.
- Morph controls are provided only when actual morph targets are imported. They are visual-only; no role, permission, identity, wallet, or persistent state changes. The file is held only in the current page session, not posted, saved to storage or included in CinemaSwarm world seeds.
- Rigid mesh batching preserves per-joint groups, materials and all triangles, excludes individually animated flippers; lightweight procedural companion mesh count 117 → 34, balanced/cinematic 135 → 34. This is structural draw-call reduction, not a measured device FPS claim.
- P'tolo has articulated pectoral fins and tail motion in all nine worlds, physical iridescent material in supported quality tiers. Existing Harbor dolphin and verified landmark GLBs remain.
- Constrained software renderers use a lower adaptive resolution floor. High tiers remain opt-in/hardware-gated.

## Private asset boundary
The user can load a private, externally maintained GLB in Companions. The public repository contains **no** reference turnaround, private avatar files, textures, private identity metadata or links to the private artifact. The procedural model remains a publicly safe fallback. Model fidelity and approval are independent of code validation.

## Acceptance gates
- Automated tests, context index, asset validation and mirror parity.
- Live review: domain traversal, imported model display, gesture and morph controls, safe reset and transitions.
- Physical-device measurement: target 30 FPS mobile and 60 FPS capable desktop; current target remains unverified. Validate all nine worlds on balanced/cinematic hardware; no cinematic quality or mobile performance claim while these gates remain open.
- Art direction: continue refining the whole map, terrain, foliage, architecture, atmospheric effects and character facial topology/rigging; no isolated showcase accepted as entire-world completion.
