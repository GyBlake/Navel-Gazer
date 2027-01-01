# Nexus canonical integration candidate (2026-12-31)

This branch starts from the current default branch and preserves the histories of
the atmospheric rendering, world asset pipeline, ring marketplace, Destiny
ontology, multimedia Veridex, and Aurelia branches. Ancestor branches include
the original Nexus 2D/3D slices, Shamayim Harbor and world genome. The Destiny
revision supersedes the earlier gestation prototype's implementation; the fuller
continuous-runtime contract is retained from PR 61. The research-only Arcanum
branch and unrelated dependency/experimental branches remain separate.

## Repairs

- Reconciled both asset-manifest contracts: the procedural placement/rendering
  manifest describes the environment; the authored-asset estate specifies
  transferable integrity-pinned models (currently empty, intentionally so).
- Kept the ring marketplace and domain permissions independent; seed envelopes
  retain both ring identity and asset-estate pointer.
- Added local routes for the 3D entry point and exact public runtime modules.
  The local Three.js dependency is pinned and served from its package; the CSP
  admits only the exact import map hash, not arbitrary inline or remote scripts.
- The public static preview uses the same runtime sources, with a separate
  pinned CDN import map. Source synchronization is checked in CI. The direct
  Harbor preview does not read/save the interactive avatar state.
- The local build and browser loader check self-contained GLB/glTF structure
  and SHA-256 before mounting; outside dependencies are rejected, rather than
  silently loading unverified bytes. The separate package-integrity contract
  supports declared dependency verification, but runtime mounting of external
  glTF resources remains deliberately unopened.
- Removed the old hardwired Studio deployment endpoint. The user enters a
  trusted Studio URL and confirms the seed transfer. JSON download remains.
- Added per-realm GPU resource cleanup, stale-load isolation, window instancing,
  actual elapsed-time FPS reporting, desktop-only SSR at half size, and
  compact/software quality tiers. Software rendering omits expensive reflection,
  shadows and post-processing; this is a fallback, not high-fidelity acceptance.
- Added a durable local supervisor proposal-cycle core: checkpoint recovery,
  deduplication, priority, bounded queues/retries, expiration, pause/resume and
  re-checking host authorization before proposals. It does **not** autonomously
  execute actions or run a background service.

## Verification boundary

The default branch had 137 tests passing. The reconciled candidate passed 250
tests locally, including route/security, preview parity, asset integrity and
durable supervisor tests. Asset validation and mathematical benchmarks passed.
A source-level cross-repository receiver check passed for all nine semantic
domains using CinemaSwarm's canonical Studio importer; a repeated import was
idempotent. This is not evidence of a live production Studio endpoint, fully
authored scene assets, multiplayer or continuous autonomous external execution.

Local Chromium traversed all nine semantic regions, activated a test companion, granted scoped context permission, acquired its ring, loaded the Harbor asset estate and restored avatar and ring after reload. Software rendering confirmed functional entry points, not target GPU performance or cinematic visual acceptance.

All production changes remain subject to review. No default-branch merge,
deployment promotion or branch deletion is part of this candidate.

## Follow-on acceptance gates

1. Real GPU/mobile frame-time and visual acceptance for all nine domains.
2. Production GLB assets and rigged avatars; authoritative physics/navigation.
3. Host-owned durable agent supervisor integration with an event scheduler,
   selected memory hydration, provider, objective and governed action broker.
4. Authenticated cross-device identity, server-authoritative economy and
   multiplayer; encrypted user-managed local memory.
5. Canonical CinemaSwarm endpoint and full browser-to-production import QA.
