# The True Arcanum
## Canonical ontology and compilation contract

**Status:** canonical working specification compiled into Navel Gazer.  
**Authority:** established user canon, with source provenance preserved.  
**Implementation:** `src/arcanum/index.mjs`.

## Canon

1. **The mandalas are the Arcanum.** A mandala is the source object, treated in this ontology as a QR-like, higher-dimensional information-bearing geometric entity. The QR comparison describes its information-bearing/decodable role; it does not mean that the source is an ordinary two-dimensional QR barcode.
2. **Numbers are the mandalas' shadows.** Numerical descriptions are derived from source geometry and topology. They do not define, replace, or outrank the mandala.
3. **Zodiacal systems and programs are shells.** They are downstream representations or interfaces mapped onto the source. They are not the source object.
4. **Cymatics is the dynamic mandalic layer.** It concerns the changing field/state associated with the geometry: frequency, amplitude, phase, resonance, interference, and pattern. The compiler requires source-bound samples or measured signals; it does not invent physical boundary conditions or claim a physical resonance has been measured when none has been supplied.
5. **EVS is cartography, not source identity.** EVS maps the mandala into a shared coordinate/relationship space while preserving its local origin, topology, adjacency, hierarchy, declared symmetry, proportions, and orientation. Shared zero is a semantic reference correspondence, not a claim of physical identity.
6. **Nexus compiles and governs the transformations.** It preserves continuity and provenance across source geometry, derived numerical shadows, cymatic state, EVS mapping, and shells.

## Canonical flow

```text
SOURCE MANDALA
    │
    ├── source geometry + topology + nested relations + orientation
    │
    ├── CYMATICS (dynamic field over the mandalic geometry)
    │
    └── NUMERICAL SHADOW (derived descriptors, never source authority)
             │
             ▼
       EVS CARTOGRAPHY
             │
             ├── preserve local zero and shared-0 correspondence
             ├── preserve graph topology and geometric invariants
             └── map into explicit coordinate basis
                      │
                      ▼
               DOMAIN SHELLS
               ├── zodiacal shells
               └── programmatic shells
```

Cymatics is a dynamic property/layer of the source mandala, not a replacement for it. Numerical shadows and shells are derived outputs. The exact runtime order may evaluate cymatic samples before or after numerical descriptors, but neither output becomes the source.

## Numerical shadow contract

The current compiler derives only descriptors supported by the supplied geometry:

- vertex and edge counts;
- source dimensionality;
- connected-component count;
- degree sequence;
- centroid and radial extent;
- edge-length range;
- nested hierarchy count;
- explicitly declared symmetry count;
- canonical vertex and adjacency records.

No numerological meaning, zodiac assignment, sacred ratio, or hidden constant is invented. Additional numeric correspondences require an explicit derivation rule and source lineage.

## Cymatics contract

A cymatic field is accepted only when it includes:

- source mandala identity;
- positive frequency;
- per-vertex amplitude and phase samples;
- observation time;
- measurement or derivation method;
- source provenance.

A time-series signal can be analyzed with the existing direct DFT implementation. This yields a spectrum of the supplied signal; it is not by itself a simulation of the mandala's physical resonant modes. Physical mode prediction additionally requires a defined medium, geometry-specific boundary conditions, material constants, and a validated solver.

## EVS contract

The EVS map retains:
- the mandala's local zero;
- the shared semantic zero reference;
- source vertex coordinates under an explicit basis transform;
- original adjacency and hierarchy;
- declared symmetries.

A basis transform is explicit. The default is an identity coordinate mapping, not a learned semantic embedding. A later learned embedding may be attached as another view only if it retains a reversible/source-linked map and does not destroy topology.

## Shell contract

A shell projection must explicitly bind a mandala vertex or edge to a shell symbol and relation. Shell data cannot overwrite the source geometry. Zodiac and program shells are represented by the same generic projection contract; no zodiacal assignments are hardcoded into the Arcanum core.

## Verification and provenance

The compiler uses the existing Navel Gazer evidence/provenance discipline. Source, observation, derivation, symbolic interpretation, and hypothesis remain distinct. A structurally valid input is not proof of an external or metaphysical claim.

## Current source inventory

- `axial_cosmology_master.md` and `axial_ontological_continuum_master_v4.md` provide the Dreamcorp/EVS shared-0 and provenance boundaries and identify the mandala's central channel in the ontological continuum.
- The established user canon supplies the specific Arcanum identity: mandalas as source; numerical shadows; zodiac and programs as shells; cymatics as the dynamic mandalic layer.
- The current Library retrieval did not surface a complete canonical mandala geometry corpus or its original source assets. The compiler therefore accepts source geometry without fabricating a corpus.

## Implementation

- `createMandala`: validates and preserves source geometry/topology.
- `deriveNumericalShadow`: derives numerical descriptors from the mandala.
- `createCymaticLayer`: attaches source-bound frequency/amplitude/phase samples.
- `analyzeCymaticSignal`: computes a DFT spectrum for a supplied signal.
- `mapMandalaToEvs`: maps coordinates while retaining topology and shared-zero semantics.
- `createShellProjection`: binds source elements to downstream shells.
- `compileArcanum`: composes the source and derived layers into one compiled artifact.

The compiled artifact is a validated compiler model. It does not claim that missing source mandalas have been reconstructed or that physical cymatic experiments have been performed.
