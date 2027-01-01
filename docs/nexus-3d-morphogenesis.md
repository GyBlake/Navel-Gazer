# Nexus 3D Morphogenesis Vertical Slice

The browser route /world3d.html adds a Three.js third-person environment and preserves the 2D atlas at /world.html.

Delivered: customizable local avatar; procedural 3D Nexus Gate and eight semantic portals; themed domain realms; keyboard movement, pointer orbit, zoom and portal transitions; browser persistence; Siren lifecycle with explicit activation approval; companion and assistant roles separated from authority; exact-domain read-only grants and revocation; versioned CinemaSwarm world-seed preview with provenance; inspectable and copyable seed JSON.

Boundaries: the browser creates a local seed preview matching the repository's navel-gazer.cinema-swarm-world-seed.v1 envelope shape. It does not call a live CinemaSwarm importer. The browser Siren lifecycle is a local demonstration, not authenticated server-side identity, durable authorization, remote LLM execution, or background autonomy. Read permission is limited to one semantic domain. Movement is a lightweight controller, not Jolt physics or Recast navigation. No multiplayer or cross-device synchronization is claimed. Three.js is loaded from a pinned CDN URL.

Controls: WASD/arrows move; mouse drag orbits; scroll zooms; E enters a nearby gate; M opens the domain atlas; click a gate to travel; WORLD SEED inspects and copies the handoff JSON.

Verify with node --test tests/world3d-runtime.test.mjs and npm test.

The seed panel supports both clipboard export and downloading a standalone JSON handoff file for a later CinemaSwarm importer.
