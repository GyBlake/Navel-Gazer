# Mathematical Substrate

## Status and boundary

This is a small, dependency-free numerical foundation for Navel Gazer. It is not a claim that physical reality is a computer program, nor that any conjecture such as the Riemann Hypothesis is proven. The public kernel remains domain-neutral: world-generation schemas, lore, game rules, and cinematic semantics belong in downstream adapters.

## Implemented primitives

- Linear algebra: finite-vector validation, scaled Euclidean norm, compensated dot product, normalization, cosine similarity, Euclidean distance, and matrix-vector multiplication.
- Complex arithmetic: construction, addition, multiplication, scaled division, magnitude, and conjugation.
- Spectral reference transform: direct discrete Fourier transform with forward convention X[k] = sum_n x[n] exp(-i 2 pi k n/N), without implicit normalization, plus dominant one-sided frequency bins.
- Weighted graph routing: immutable directed positive-weight graphs and Dijkstra shortest paths.

## Numerical contracts

Inputs must be finite JavaScript numbers. Dimension mismatches are errors, never silently truncated. Zero vectors cannot be normalized or used for cosine similarity. Operations reject results outside the finite numeric range. The direct DFT is O(N squared), intended for small reference signals, not large production signals. Graph edge weights must be strictly positive; bidirectional travel requires two explicit directed edges.

## Validation

Tests combine analytical fixtures, edge cases, explicit floating-point tolerances, and deterministic generated properties. This is numerical software validation, not a formal proof assistant. A later high-assurance path may add interval arithmetic, arbitrary precision, independent implementations, and differential testing.

## Extension gates

Every new mathematical capability must include a bounded contract, assumptions, independently computed fixtures, numerical edge-case tests, complexity and memory analysis, reproducible workload, and a real downstream consumer. Do not add placeholder implementations for persistent homology, quantum error correction, or physical-field reconstruction without domain-specific definitions.
