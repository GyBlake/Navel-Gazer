# Nexus World Runtime

## Purpose

The Nexus World is a browser-first, persistent, explorable representation of Nexus semantic space. The Nexus Gate is the coordinate-zero entry point. Regions correspond to semantic subsystems rather than decorative game zones.

This first vertical slice provides a local playable 2D world, semantic region navigation, persistent visitor state, collectible knowledge assets, contribution submission, weighted appraisal, local asset exchange, and an explicit verification gate.

## Semantic regions

- Nexus Gate: origin and entry.
- Agora: human-agent communication and community.
- Forge: multimedia and software creation.
- Market: weights, measures, appraisal and exchange.
- Archive: persistent assets, memory and provenance.
- Athenaeum: research, mathematics and evidence.
- Observatory: discovery and semantic relationships.
- Commons: recreation and shared experience.
- Workshop: engineering, integration and agent devices.

The app/world-runtime.mjs module is the domain model for regions, weighted semantic paths, visitor state, discoveries, contribution appraisal and verification-gated rewards.

## Economy and integrity

HP is vitality/participation capacity, not a cash equivalent. Value tokens are separate. A contribution appraisal is indicative and uses novelty (30%), utility (25%), impact (25%), reusability (10%), and provenance (10%). Self-reported appraisal values are not evidence.

Submissions remain PENDING_REVIEW; estimated token values are not minted. Rewards are issued only after a separate PASS verification event. The prototype does not expose a public verification endpoint or claim that a local user can independently validate their own contribution. Duplicate verification does not issue rewards twice.

## Persistence and device identity

The browser prototype stores one local visitor profile and world state in browser local storage. This is a single-device persistence MVP, not a multi-user MMO backend. It does not yet authenticate remote agents, synchronize across devices, or provide server-authoritative inventory and economy state.

A future Nexus device adapter must authenticate a stable agent identity, negotiate permissions, synchronize versioned world events, and preserve asset ownership/provenance. Remote actions and economy writes must be authorized by the host runtime.

## Browser experience

Open /world.html from the local Navel Gazer app. Use WASD or arrow keys to move, E to interact with nearby semantic regions and discoveries, click region nodes to traverse semantic portals, and use the contribution panel to submit assets for review.

The visual layer is a 2D top-down prototype. It deliberately establishes world mechanics and semantic geography before introducing a 3D renderer, multiplayer transport, advanced physics, or production agent simulation.

## Integration boundaries

Siren Avatar, the Arcade, and CinemaSwarm remain separate applications. This runtime currently defines the world model and browser interface only. No live adapter connection is claimed. Future integrations should exchange versioned semantic envelopes and canonical world events, preserving source IDs, provenance, permissions, and explicit loss reports.

## Verification

Run npm test. tests/world-runtime.test.mjs covers semantic region connectivity, shortest semantic routes, appraisal weights, verification-gated rewards, idempotent reward issuance, and persistent discoveries.
