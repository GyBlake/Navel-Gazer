# Nexus authored asset estate, revision 2
This is a review candidate, not an assertion of film-ready art or a production release.

## Upstream to downstream
- Nine semantic identities, rendering profiles and art directions establish the canonical domain and geography.
- Original hard-surface geometry authored in `scripts/compile-nexus-landmarks.mjs` exports nine actual GLB 2.0 models. Rebuild with that script, then use `--check` to verify byte-for-byte reproducibility. Each asset is licensed under the repository's Apache-2.0 license; source and SHA-256 are pinned.
- Each world has both a browser asset manifest under `assets/worlds/` and a package/scene manifest under `worlds/`. The synchronized website includes the exact same GLB bytes. The validator independently counts triangles including EXT_mesh_gpu_instancing. The browser verifies hash and geometry budgets before mounting the landmark. Existing procedural landmarks are fallback, not overlaid with verified geometry.
- Original art direction per world includes skyline, skyline material patterns, geographic silhouette, textured terrain, roads, lamps, foliage, gradient atmosphere. Shamayim Harbor preserves its previous palace, harbor, and crystal dolphin; its new GLB is a foreground promenade.
- Siren's visual stand-in is improved but **not an approved character rig**. The new private companion import reads a user-selected, self-contained GLB only in browser memory, bounded by 20 MB / 150k triangles. No uploaded image, model or private filename is transmitted/stored/exported to CinemaSwarm. An idle animation is played if present. It is a visualization only and never mutates activation, ring or authorization. The actual source character sheet remains private, and an authored production character mesh still needs to be supplied or created.
- CinemaSwarm world seed points to the correct revision-2 asset estate for each of the nine domains. Seed handoff stays explicitly authorized; it does not send on preview.
- Local app has explicit static-module allowlist for every graphics module and binary assets. Public and local mirrors verified by sync.
- The live browser shows actual mount status and measured rendering metrics in the companion panel. Tier startup and adaptive resolution still protect low-performance hardware. Lightweight is deliberately stylized; balancing and cinematic quality require hardware QA.
