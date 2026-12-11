# Benchmark Reference Metrics and Evaluation Plan

Last reviewed: 2026-12-10.

## Principle

Public benchmarks are external reference meters, not a single blended score. Every result must record benchmark version, task, dataset split, metric, evaluator version, hardware, runtime, and exact repository revision.

## Reference suites

| Suite | Scope | Metrics and use |
|---|---|---|
| MTEB English v2 and relevant multilingual/multimodal tracks | Embedding quality across retrieval, clustering, classification, reranking, pair classification, and semantic similarity | Task-level scores; use nDCG@10 for retrieval and the metric defined by each task. Compare only identical task/version/protocol. |
| BEIR | Heterogeneous zero-shot retrieval across domains | Per-dataset nDCG@10 and Recall@100. Do not invent a universal aggregate because dataset subsets vary. Retain BM25 as a lexical baseline. |
| LongBench v2 | Long-context understanding and reasoning, 503 questions across six task categories and contexts from 8k to 2M words | Accuracy by task and context-length band, only after memory/reasoning integration exists. |
| MLPerf Inference | Model-serving throughput and latency under defined workloads | Use only for a concrete supported inference deployment, not for this numerical utility library. |

Official references:
- MTEB: https://docs.mteb.org/overview/ and https://docs.mteb.org/overview/available_benchmarks/
- MTEB English v2 leaderboard: https://leaderboard.mteb.org/benchmark/MTEB-eng-v2
- BEIR paper: https://arxiv.org/abs/2104.08663
- LongBench v2: https://aclanthology.org/2025.acl-long.183/
- MLCommons results: https://results.mlcommons.org/

## Repository-local measurements

The math baseline reports repeated-run median per-operation latency and p95 per-run mean latency for cosine similarity on 384-dimensional vectors, direct DFT on 128 samples, and Dijkstra routing on a fixed 100-node directed graph. These are machine-specific microbenchmarks, not MTEB, BEIR, LongBench, or MLPerf scores.

Run npm run bench:math. Existing runtime measurements remain available through npm run bench:runtime.

## Evaluation roadmap

1. Mathematical correctness: analytical fixtures, edge cases, deterministic property tests, and differential checks against an independent implementation.
2. Retrieval quality: after an embedding provider and corpus adapter exist, run MTEB English v2 and BEIR per task/dataset; record nDCG@10, Recall@100, latency, memory, vector dimension, and index-build time.
3. Continuity: after memory/retrieval workflows exist, evaluate LongBench v2 where licensing and task format permit; maintain a separate versioned known-answer continuity suite.
4. Deployment efficiency: use MLPerf only for a supported inference workload; otherwise report application-specific throughput, latency, and resource use.
5. World-model quality: maintain a deterministic synthetic suite for graph connectivity, route optimality, state-transition consistency, world-seed round trips, and replay determinism. Keep cinematic and gameplay quality as separate human-reviewed evaluations.

Every report must include commit SHA, runtime, hardware, dataset/version, exact metric direction, sample/run counts, median and dispersion, failures/skips, and baseline comparison. Acceptance thresholds must be set before execution.
