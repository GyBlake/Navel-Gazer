import { discreteFourierTransform, dominantFrequencyBins } from '../math/spectral.mjs';

const finite = (value, label) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(label + ' must be finite');
  return value;
};
const nonEmpty = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(label + ' must be a non-empty string');
  return value.trim();
};
const sorted = (values) => [...values].sort((a, b) => String(a).localeCompare(String(b)));
const distance = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));

function validateHierarchy(vertices, hierarchy) {
  if (!Array.isArray(hierarchy)) throw new TypeError('hierarchy must be an array');
  const ids = new Set(vertices.map((vertex) => vertex.id));
  const parentOf = new Map();
  for (const [index, relation] of hierarchy.entries()) {
    const child = nonEmpty(relation?.child, 'hierarchy[' + index + '].child');
    const parent = nonEmpty(relation?.parent, 'hierarchy[' + index + '].parent');
    if (!ids.has(child) || !ids.has(parent)) throw new Error('Hierarchy references unknown vertex');
    if (child === parent || parentOf.has(child)) throw new Error('Hierarchy must be a single-parent acyclic forest');
    parentOf.set(child, parent);
  }
  for (const child of parentOf.keys()) {
    const seen = new Set([child]);
    let cursor = parentOf.get(child);
    while (cursor !== undefined) {
      if (seen.has(cursor)) throw new Error('Hierarchy cycle detected');
      seen.add(cursor);
      cursor = parentOf.get(cursor);
    }
  }
  return Object.freeze([...hierarchy].map((item) => Object.freeze({ child: item.child, parent: item.parent }))
    .sort((a, b) => a.parent.localeCompare(b.parent) || a.child.localeCompare(b.child)));
}

/**
 * The mandala is the source object. Its geometry and topology are retained
 * before any numerical shadow, EVS map, cymatic state, or shell is derived.
 */
export function createMandala({ id, source, dimension, vertices, edges, hierarchy = [], symmetries = [], orientation = null } = {}) {
  id = nonEmpty(id, 'id');
  if (!source || typeof source !== 'object') throw new TypeError('source provenance is required');
  const sourceRecord = Object.freeze({
    kind: nonEmpty(source.kind, 'source.kind'),
    reference: nonEmpty(source.reference, 'source.reference'),
    provenance: nonEmpty(source.provenance, 'source.provenance')
  });
  if (!Number.isInteger(dimension) || dimension < 1) throw new RangeError('dimension must be a positive integer');
  if (!Array.isArray(vertices) || !vertices.length) throw new TypeError('vertices must be a non-empty array');
  if (!Array.isArray(edges)) throw new TypeError('edges must be an array');

  const normalizedVertices = vertices.map((vertex, index) => {
    const vertexId = nonEmpty(vertex?.id, 'vertices[' + index + '].id');
    if (!Array.isArray(vertex.position) || vertex.position.length !== dimension) throw new RangeError('Vertex position dimension mismatch: ' + vertexId);
    const position = vertex.position.map((value, axis) => finite(value, vertexId + '.position[' + axis + ']'));
    return Object.freeze({ id: vertexId, position: Object.freeze(position), ...(vertex.label ? { label: String(vertex.label) } : {}) });
  }).sort((a, b) => a.id.localeCompare(b.id));

  const ids = normalizedVertices.map((vertex) => vertex.id);
  if (new Set(ids).size !== ids.length) throw new Error('Vertex identifiers must be unique');
  const known = new Set(ids);
  const edgeKeys = new Set();
  const normalizedEdges = edges.map((edge, index) => {
    const from = nonEmpty(edge?.from, 'edges[' + index + '].from');
    const to = nonEmpty(edge?.to, 'edges[' + index + '].to');
    if (!known.has(from) || !known.has(to)) throw new Error('Edge endpoint is not a source vertex');
    if (from === to) throw new Error('Self-edges are not supported');
    const [a, b] = sorted([from, to]);
    const key = a + '\u0000' + b;
    if (edgeKeys.has(key)) throw new Error('Duplicate undirected edge');
    edgeKeys.add(key);
    return Object.freeze({ from: a, to: b, length: distance(normalizedVertices.find((v) => v.id === a).position, normalizedVertices.find((v) => v.id === b).position), ...(edge.relation ? { relation: String(edge.relation) } : {}) });
  }).sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));

  const normalizedHierarchy = validateHierarchy(normalizedVertices, hierarchy);
  if (!Array.isArray(symmetries)) throw new TypeError('symmetries must be an array');
  const declaredSymmetries = Object.freeze(symmetries.map((entry, i) => Object.freeze({
    name: nonEmpty(entry?.name, 'symmetries[' + i + '].name'),
    order: entry.order === undefined ? null : finite(entry.order, 'symmetry order'),
    provenance: nonEmpty(entry?.provenance, 'symmetry provenance')
  })).sort((a, b) => a.name.localeCompare(b.name)));
  let normalizedOrientation = null;
  if (orientation !== null) {
    if (!Array.isArray(orientation) || orientation.length !== dimension) throw new RangeError('orientation dimension mismatch');
    normalizedOrientation = Object.freeze(orientation.map((value, i) => finite(value, 'orientation[' + i + ']')));
  }

  const adjacency = Object.fromEntries(ids.map((vertexId) => [vertexId, []]));
  for (const edge of normalizedEdges) {
    adjacency[edge.from].push(edge.to);
    adjacency[edge.to].push(edge.from);
  }
  for (const key of ids) adjacency[key].sort();

  return Object.freeze({
    schema: 'dreamcorp.arcanum.mandala.v1',
    id,
    source: sourceRecord,
    dimension,
    vertices: Object.freeze(normalizedVertices),
    edges: Object.freeze(normalizedEdges),
    adjacency: Object.freeze(Object.fromEntries(Object.entries(adjacency).map(([key, value]) => [key, Object.freeze(value)]))),
    hierarchy: normalizedHierarchy,
    symmetries: declaredSymmetries,
    orientation: normalizedOrientation
  });
}

/** Numbers are derived descriptors of the source geometry, never its authority. */
export function deriveNumericalShadow(mandala) {
  if (mandala?.schema !== 'dreamcorp.arcanum.mandala.v1') throw new TypeError('Canonical Arcanum mandala required');
  const positions = mandala.vertices.map((vertex) => vertex.position);
  const centroid = Array.from({ length: mandala.dimension }, (_, axis) =>
    positions.reduce((sum, point) => sum + point[axis], 0) / positions.length);
  const radii = positions.map((point) => distance(point, centroid));
  const edgeLengths = mandala.edges.map((edge) => edge.length);
  const degrees = mandala.vertices.map((vertex) => mandala.adjacency[vertex.id].length).sort((a, b) => a - b);
  const visited = new Set();
  let connectedComponents = 0;
  for (const vertex of mandala.vertices) {
    if (visited.has(vertex.id)) continue;
    connectedComponents += 1;
    const stack = [vertex.id];
    visited.add(vertex.id);
    while (stack.length) {
      for (const neighbor of mandala.adjacency[stack.pop()]) {
        if (!visited.has(neighbor)) { visited.add(neighbor); stack.push(neighbor); }
      }
    }
  }
  const round = (value) => Number(value.toPrecision(14));
  return Object.freeze({
    schema: 'dreamcorp.arcanum.numerical-shadow.v1',
    sourceMandalaId: mandala.id,
    derivation: 'deterministic geometric and graph descriptors; no numerological assignments',
    vertexCount: mandala.vertices.length,
    edgeCount: mandala.edges.length,
    dimension: mandala.dimension,
    connectedComponents,
    degreeSequence: Object.freeze(degrees),
    centroid: Object.freeze(centroid.map(round)),
    radiusRange: Object.freeze([round(Math.min(...radii)), round(Math.max(...radii))]),
    edgeLengthRange: Object.freeze(edgeLengths.length ? [round(Math.min(...edgeLengths)), round(Math.max(...edgeLengths))] : [null, null]),
    hierarchyRelationCount: mandala.hierarchy.length,
    declaredSymmetryCount: mandala.symmetries.length,
    topology: Object.freeze({
      vertexIds: Object.freeze(mandala.vertices.map((vertex) => vertex.id)),
      undirectedEdges: Object.freeze(mandala.edges.map((edge) => Object.freeze([edge.from, edge.to]))),
      componentCount: connectedComponents
    })
  });
}

/**
 * Cymatic data is a dynamic layer over the mandala. Field samples must be
 * supplied with their measurement/derivation provenance; this module does
 * not invent material constants or boundary conditions.
 */
export function createCymaticLayer({ mandala, frequencyHz, observedAt, method, source, samples } = {}) {
  if (mandala?.schema !== 'dreamcorp.arcanum.mandala.v1') throw new TypeError('Canonical Arcanum mandala required');
  frequencyHz = finite(frequencyHz, 'frequencyHz');
  if (frequencyHz <= 0) throw new RangeError('frequencyHz must be positive');
  if (!Array.isArray(samples) || !samples.length) throw new TypeError('cymatic samples are required');
  const known = new Set(mandala.vertices.map((vertex) => vertex.id));
  const seen = new Set();
  const normalized = samples.map((sample, index) => {
    const nodeId = nonEmpty(sample?.nodeId, 'samples[' + index + '].nodeId');
    if (!known.has(nodeId)) throw new Error('Cymatic sample references an unknown source vertex');
    if (seen.has(nodeId)) throw new Error('Cymatic sample must reference each source vertex at most once');
    seen.add(nodeId);
    const amplitude = finite(sample.amplitude, 'sample amplitude');
    const phaseRad = finite(sample.phaseRad, 'sample phaseRad');
    if (amplitude < 0) throw new RangeError('Cymatic amplitude cannot be negative');
    return Object.freeze({ nodeId, amplitude, phaseRad });
  }).sort((a, b) => a.nodeId.localeCompare(b.nodeId));
  const real = normalized.reduce((sum, item) => sum + item.amplitude * Math.cos(item.phaseRad), 0);
  const imaginary = normalized.reduce((sum, item) => sum + item.amplitude * Math.sin(item.phaseRad), 0);
  return Object.freeze({
    schema: 'dreamcorp.arcanum.cymatics.v1',
    sourceMandalaId: mandala.id,
    frequencyHz,
    observedAt: nonEmpty(observedAt, 'observedAt'),
    method: nonEmpty(method, 'method'),
    source: nonEmpty(source, 'source'),
    samples: Object.freeze(normalized),
    resultant: Object.freeze({ amplitude: Math.hypot(real, imaginary), phaseRad: Math.atan2(imaginary, real) }),
    status: 'SOURCE_BOUND_FIELD'
  });
}

export function analyzeCymaticSignal(signal, sampleRate, { count = 5 } = {}) {
  const transform = discreteFourierTransform(signal);
  const peaks = dominantFrequencyBins(signal, sampleRate, { count });
  return Object.freeze({
    schema: 'dreamcorp.arcanum.cymatic-spectrum.v1',
    method: 'direct-discrete-fourier-transform',
    sampleCount: signal.length,
    sampleRate,
    peaks: Object.freeze(peaks),
    spectrum: Object.freeze(transform)
  });
}

/** EVS cartography preserves local coordinates and topology; it does not collapse source identity. */
export function mapMandalaToEvs(mandala, { sharedZero = 'EVS:0', basis = null } = {}) {
  if (mandala?.schema !== 'dreamcorp.arcanum.mandala.v1') throw new TypeError('Canonical Arcanum mandala required');
  sharedZero = nonEmpty(sharedZero, 'sharedZero');
  let transform = basis;
  if (transform === null) transform = Array.from({ length: mandala.dimension }, (_, row) =>
    Array.from({ length: mandala.dimension }, (_, column) => row === column ? 1 : 0));
  if (!Array.isArray(transform) || !transform.length) throw new TypeError('basis must be a non-empty matrix');
  const targetDimension = transform.length;
  for (const [rowIndex, row] of transform.entries()) {
    if (!Array.isArray(row) || row.length !== mandala.dimension) throw new RangeError('basis column count must match source dimension');
    row.forEach((value, column) => finite(value, 'basis[' + rowIndex + '][' + column + ']'));
  }
  const coordinates = mandala.vertices.map((vertex) => Object.freeze({
    vertexId: vertex.id,
    coordinates: Object.freeze(transform.map((row) => row.reduce((sum, value, i) => sum + value * vertex.position[i], 0)))
  }));
  return Object.freeze({
    schema: 'dreamcorp.evs.mandala-map.v1',
    sourceMandalaId: mandala.id,
    sourceDimension: mandala.dimension,
    targetDimension,
    localZero: 'MANDALA:' + mandala.id + ':LOCAL_ZERO',
    sharedZero,
    zeroRelation: 'semantic-reference-correspondence-not-physical-identity',
    coordinates: Object.freeze(coordinates),
    topology: Object.freeze({
      vertices: Object.freeze(mandala.vertices.map((vertex) => vertex.id)),
      edges: Object.freeze(mandala.edges.map((edge) => Object.freeze([edge.from, edge.to]))),
      hierarchy: mandala.hierarchy,
      declaredSymmetries: mandala.symmetries
    }),
    basis: Object.freeze(transform.map((row) => Object.freeze([...row])))
  });
}

/** A zodiac/program/etc. is a downstream shell, never the source mandala. */
export function createShellProjection({ id, mandala, shellType, bindings, source } = {}) {
  if (mandala?.schema !== 'dreamcorp.arcanum.mandala.v1') throw new TypeError('Canonical Arcanum mandala required');
  id = nonEmpty(id, 'id');
  shellType = nonEmpty(shellType, 'shellType');
  source = nonEmpty(source, 'source');
  if (!Array.isArray(bindings)) throw new TypeError('bindings must be an array');
  const vertexIds = new Set(mandala.vertices.map((vertex) => vertex.id));
  const edgeIds = new Set(mandala.edges.map((edge) => edge.from + '::' + edge.to));
  const normalized = bindings.map((binding, index) => {
    const elementType = nonEmpty(binding?.elementType, 'bindings[' + index + '].elementType');
    const elementId = nonEmpty(binding?.elementId, 'bindings[' + index + '].elementId');
    const known = elementType === 'vertex' ? vertexIds.has(elementId) :
      elementType === 'edge' ? edgeIds.has(elementId) : false;
    if (!known) throw new Error('Shell binding references an unknown mandala element');
    return Object.freeze({
      elementType,
      elementId,
      shellSymbol: nonEmpty(binding.shellSymbol, 'shellSymbol'),
      relation: nonEmpty(binding.relation, 'relation')
    });
  });
  return Object.freeze({
    schema: 'dreamcorp.arcanum.shell-projection.v1',
    id,
    sourceMandalaId: mandala.id,
    shellType,
    source,
    bindings: Object.freeze(normalized),
    authority: 'DERIVED_REPRESENTATION_NOT_SOURCE'
  });
}

export function compileArcanum({ mandala, cymaticLayer = null, shells = [] } = {}) {
  if (mandala?.schema !== 'dreamcorp.arcanum.mandala.v1') throw new TypeError('Canonical Arcanum mandala required');
  if (cymaticLayer !== null && (cymaticLayer.schema !== 'dreamcorp.arcanum.cymatics.v1' || cymaticLayer.sourceMandalaId !== mandala.id)) {
    throw new Error('Cymatic layer must belong to the source mandala');
  }
  if (!Array.isArray(shells) || shells.some((shell) => shell?.schema !== 'dreamcorp.arcanum.shell-projection.v1' || shell.sourceMandalaId !== mandala.id)) {
    throw new Error('Every shell projection must belong to the source mandala');
  }
  return Object.freeze({
    schema: 'dreamcorp.arcanum.compiled.v1',
    ontology: 'MANDALA_SOURCE / NUMERICAL_SHADOW / CYMATICS_DYNAMIC_LAYER / EVS_CARTOGRAPHY / DOMAIN_SHELLS',
    source: mandala,
    numericalShadow: deriveNumericalShadow(mandala),
    cymatics: cymaticLayer,
    evs: mapMandalaToEvs(mandala),
    shells: Object.freeze([...shells]),
    compileStatus: 'COMPILED_SOURCE_MODEL',
    verification: Object.freeze({
      sourceGeometry: 'STRUCTURALLY_VALIDATED',
      numericalShadow: 'DERIVED_FROM_SOURCE_GEOMETRY',
      cymatics: cymaticLayer ? 'SOURCE_BOUND_FIELD_ATTACHED' : 'UNMEASURED',
      evsCartography: 'TOPOLOGY_PRESERVED',
      shells: 'EXPLICIT_BINDINGS_ONLY',
      physicalOrMetaphysicalClaims: 'NOT_INFERRED_BY_COMPILER'
    })
  });
}
