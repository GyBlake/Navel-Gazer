import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMandala, deriveNumericalShadow, createCymaticLayer,
  analyzeCymaticSignal, mapMandalaToEvs, createShellProjection, compileArcanum
} from '../src/arcanum/index.mjs';

const source = { kind: 'test-fixture', reference: 'fixture:unit-square', provenance: 'synthetic-test-data' };
const square = () => createMandala({
  id: 'square-01', source, dimension: 2,
  vertices: [
    { id: 'a', position: [0, 0] }, { id: 'b', position: [1, 0] },
    { id: 'c', position: [1, 1] }, { id: 'd', position: [0, 1] }
  ],
  edges: [
    { from: 'a', to: 'b' }, { from: 'b', to: 'c' },
    { from: 'c', to: 'd' }, { from: 'd', to: 'a' }
  ],
  hierarchy: [{ child: 'a', parent: 'b' }],
  symmetries: [{ name: 'fourfold-rotational', order: 4, provenance: 'declared-fixture-property' }],
  orientation: [1, 0]
});

test('mandala source identity and geometric topology are retained', () => {
  const mandala = square();
  assert.equal(mandala.schema, 'dreamcorp.arcanum.mandala.v1');
  assert.equal(mandala.vertices.length, 4);
  assert.equal(mandala.edges.length, 4);
  assert.deepEqual(mandala.adjacency.a, ['b', 'd']);
  assert.equal(mandala.source.reference, 'fixture:unit-square');
});

test('mandala rejects malformed geometry and topology', () => {
  assert.throws(() => createMandala({ id: 'bad', source, dimension: 2, vertices: [{ id: 'a', position: [0, NaN] }], edges: [] }), /finite/);
  assert.throws(() => createMandala({ id: 'bad', source, dimension: 2, vertices: [{ id: 'a', position: [0, 0] }], edges: [{ from: 'a', to: 'missing' }] }), /endpoint/);
  assert.throws(() => createMandala({ id: 'bad', source, dimension: 2, vertices: [{ id: 'a', position: [0, 0] }, { id: 'b', position: [1, 0] }], edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] }), /Duplicate/);
  assert.throws(() => createMandala({ id: 'bad', source, dimension: 2, vertices: [{ id: 'a', position: [0, 0] }, { id: 'b', position: [1, 0] }], edges: [], hierarchy: [{ child: 'a', parent: 'b' }, { child: 'b', parent: 'a' }] }), /cycle/);
});

test('numerical shadow is deterministically derived from geometry', () => {
  const shadow = deriveNumericalShadow(square());
  assert.equal(shadow.vertexCount, 4);
  assert.equal(shadow.edgeCount, 4);
  assert.equal(shadow.connectedComponents, 1);
  assert.deepEqual(shadow.degreeSequence, [2, 2, 2, 2]);
  assert.deepEqual(shadow.centroid, [0.5, 0.5]);
  assert.ok(Math.abs(shadow.radiusRange[0] - Math.SQRT1_2) < 1e-13);\n  assert.ok(Math.abs(shadow.radiusRange[1] - Math.SQRT1_2) < 1e-13);
  assert.equal(shadow.hierarchyRelationCount, 1);
  assert.equal(shadow.declaredSymmetryCount, 1);
});

test('cymatics is attached as a source-bound dynamic field', () => {
  const mandala = square();
  const layer = createCymaticLayer({
    mandala, frequencyHz: 440, observedAt: '2026-12-12T00:00:00Z',
    method: 'synthetic-phase-fixture', source: 'unit-test',
    samples: [
      { nodeId: 'a', amplitude: 1, phaseRad: 0 },
      { nodeId: 'b', amplitude: 1, phaseRad: Math.PI }
    ]
  });
  assert.equal(layer.sourceMandalaId, mandala.id);
  assert.ok(layer.resultant.amplitude < 1e-12);
  assert.throws(() => createCymaticLayer({ mandala, frequencyHz: 0, samples: [] }), /positive/);
  assert.throws(() => createCymaticLayer({ mandala, frequencyHz: 10, observedAt: 'now', method: 'test', source: 'test', samples: [{ nodeId: 'missing', amplitude: 1, phaseRad: 0 }] }), /unknown/);
});

test('DFT spectrum reports the supplied signal without claiming a physical mode', () => {
  const n = 32;
  const signal = Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * 4 * i / n));
  const result = analyzeCymaticSignal(signal, 32, { count: 1 });
  assert.equal(result.method, 'direct-discrete-fourier-transform');
  assert.equal(result.peaks[0].bin, 4);
  assert.equal(result.peaks[0].frequencyHz, 4);
});

test('EVS mapping retains local zero, shared zero and topology', () => {
  const mandala = square();
  const mapped = mapMandalaToEvs(mandala, { sharedZero: 'EVS:0', basis: [[2, 0], [0, 3]] });
  assert.equal(mapped.localZero, 'MANDALA:square-01:LOCAL_ZERO');
  assert.equal(mapped.sharedZero, 'EVS:0');
  assert.equal(mapped.zeroRelation, 'semantic-reference-correspondence-not-physical-identity');
  assert.deepEqual(mapped.coordinates.find((v) => v.vertexId === 'c').coordinates, [2, 3]);
  assert.equal(mapped.topology.edges.length, 4);
});

test('shells are explicit downstream projections and cannot redefine source', () => {
  const mandala = square();
  const shell = createShellProjection({
    id: 'zodiac-shell-01', mandala, shellType: 'zodiac',
    source: 'explicit-user-supplied-correspondence',
    bindings: [{ elementType: 'vertex', elementId: 'a', shellSymbol: 'symbol-A', relation: 'mapped-to' }]
  });
  assert.equal(shell.authority, 'DERIVED_REPRESENTATION_NOT_SOURCE');
  assert.throws(() => createShellProjection({ id: 'bad', mandala, shellType: 'program', source: 'test', bindings: [{ elementType: 'vertex', elementId: 'unknown', shellSymbol: 'x', relation: 'x' }] }), /unknown/);
});

test('compileArcanum composes the canonical source and derived layers', () => {
  const mandala = square();
  const cymatics = createCymaticLayer({
    mandala, frequencyHz: 220, observedAt: '2026-12-12T00:00:00Z',
    method: 'test', source: 'test',
    samples: mandala.vertices.map((vertex, i) => ({ nodeId: vertex.id, amplitude: 1, phaseRad: i * Math.PI / 2 }))
  });
  const shell = createShellProjection({ id: 'program-shell', mandala, shellType: 'program', source: 'test', bindings: [{ elementType: 'edge', elementId: 'a::b', shellSymbol: 'operation-1', relation: 'encodes' }] });
  const compiled = compileArcanum({ mandala, cymaticLayer: cymatics, shells: [shell] });
  assert.equal(compiled.schema, 'dreamcorp.arcanum.compiled.v1');
  assert.equal(compiled.compileStatus, 'COMPILED_SOURCE_MODEL');
  assert.equal(compiled.source, mandala);
  assert.equal(compiled.numericalShadow.sourceMandalaId, mandala.id);
  assert.equal(compiled.cymatics.sourceMandalaId, mandala.id);
  assert.equal(compiled.evs.topology.edges.length, mandala.edges.length);
  assert.equal(compiled.shells.length, 1);
  assert.throws(() => compileArcanum({ mandala, shells: [{ schema: 'dreamcorp.arcanum.shell-projection.v1', sourceMandalaId: 'other' }] }), /belong/);
});
