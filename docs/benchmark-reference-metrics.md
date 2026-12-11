# Benchmark Reference Metrics and Evaluation Plan

Last reviewed: 2026-12-10.

## Principle

Public benchmarks are external reference meters, not a single blended score. Every result must record benchmark version, task, dataset split, metric, evaluator version, hardware, runtime, and exact repository revision.

## Reference suites

| Suite | Scope | Metrics and use |
|---|---|---|
| MTEB English v2 and relevant multilingual/multimodal tracks | Embedding quality across retrieval, clustering, classification, reranking, pair classification, and semantic similarity | The official English v2 board currently lists 41 tasks across 7 task types. Use task-level scores; nDCG@10 for retrieval and the metric defined by each task elsewhere. Compare only identical task/version/protocol. |
| BEIR | Heterogeneous zero-shot retrieval across domains | Per-dataset nDCG@10 and Recall@100. Do not invent a universal aggregate because dataset subsets vary. Retain BM25 as a lexical baseline. |
| LongBench v2 | Long-context understanding and reasoning, 503 questions across six task categories and contexts from 8k to 2M words | Accuracy by task and context-length band, only after memory/reasoning integration exists. |
| MLPerf Endpoints / Inference | Model-serving throughput and interactivity under defined workloads | The current MLCommons results page lists Endpoints v1.0 (released 2026-12-02, 30 submissions) and Training v6.1 (released 2026-11-16). Use Endpoints only for a concrete supported inference deployment, not for this numerical utility library. |

Official references:
- MTEB: https://docs.mteb.org/overview/ and https://docs.mteb.org/overview/available_benchmarks/
- MTEB English v2 leaderboard: https://leaderboard.mteb.org/benchmark/MTEB-eng-v2
- BEIR paper: https://arxiv.org/abs/2104.08663
- LongBench v2: https://aclanthology.org/2025.acl-long.183/
- MLCommons results: https://results.mlcommons.org/

## First CI reference snapshot

Captured from GitHub Actions on ubuntu-latest, Node v24.22.3, x64. Source revision: ef975cf2af7414bc6ada10a59109da2286153198. Fifteen runs per workload.

| Workload | Median latency | p95 per-run mean | Median throughput |
|---|---:|---:|---:|
| Cosine similarity, 384 dimensions | 0.014056 ms | 0.020797 ms | 71,144 ops/s |
| Direct DFT, 128 samples | 0.536978 ms | 0.583657 ms | 1,862 ops/s |
| Dijkstra, 100-node directed graph | 0.197761 ms | 0.480996 ms | 5,057 ops/s |

The p95 column is the 95th percentile of per-run mean latency, not request-level p95. The raw snapshot is stored at benchmarks/results/ci-reference-2026-12-11-node24-linux-x64.json. These measurements are a single machine-specific regression baseline, not a cross-machine ranking or MTEB/BEIR score.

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
