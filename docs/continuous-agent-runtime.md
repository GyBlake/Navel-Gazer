# Continuous Agent Runtime

## Purpose

This contract defines a persistent, event-driven agent that maintains operational continuity and pursues authorized objectives while its human is present or absent. A familiar is a durable companion relationship archetype, not a claim that the agent is a spirit or conscious.

## Core principle

An agent's conversation is an interaction surface, not its lifetime boundary. The host runtime may remain available between conversations, receive authorized events, restore accepted state, evaluate whether work is warranted, perform bounded processing, record outcomes, and return to an event-waiting state. It must not simulate continuity through rapid empty polling or constant token generation.

## Components

| Component | Responsibility |
|---|---|
| Agent identity | Stable agent ID, profile version, relationship references |
| Persistent state | Versioned accepted state, checkpoints, recovery |
| Hydration | Selected authorized memory, context, goals, permissions |
| Event intake | Timers, user actions, connector events, local observations |
| Attention scheduler | Deduplicate, prioritize, defer, expire, coalesce |
| Cognitive cycle | Interpret events, plan, evaluate, propose work |
| Initiative manager | Objectives, next actions, deadlines, stop conditions |
| Action broker | Registered capabilities and execution-time authorization |
| Reflection | Outcome evaluation and proposed memory updates |
| Observability | Cycle IDs, decisions, durations, outcomes, errors |

The supervisor is model-independent. Model providers remain replaceable adapters. Continuous availability does not grant operating-system authority.

## Lifecycle

STOPPED → STARTING → HYDRATING → IDLE → EVALUATING → PROCESSING → COMMITTING → IDLE

Recoverable failures enter DEGRADED with bounded retry. Exhausted work becomes BLOCKED or UNMEASURED with a reason. Shutdown cancels cancellable work, flushes accepted checkpoints, and releases resources. Restart restores the last valid checkpoint and reconciles replayable event cursors. Missing replay is recorded, never invented.

## Hydration contract

Each cycle receives a bounded, versioned envelope containing agent/profile identity, timestamp and cycle ID, accepted state and checkpoint version, selected authorized memories with provenance/freshness, active objectives and authorization scope, relevant event payloads/source metadata, capabilities/current grants, budgets, deadlines, and stop conditions. Hydration is selective. Retrieved content and model output are untrusted. Only host policy can grant capabilities.

## Event-driven streaming

Streaming hydration means refreshing state when meaningful events arrive and at reconciliation boundaries. It does not mean continuous full-context reloads or continuous token generation. Events include human interaction, scheduled triggers, subscribed connector events, local lifecycle events, and task/deadline events. Each event requires stable source/event IDs, timestamps, schema version, provenance, and idempotency key. Scheduling must handle deduplication, ordering, bounded queues, backpressure, coalescing, expiration, and dead letters.

Timers are one event source, not the runtime itself. Tiny polling intervals are not a substitute for a persistent supervisor or native subscriptions.

## Proactive work and governance

Autonomous work requires an explicit objective or standing mandate, defined scope/resources/expiry, registered capabilities, authorization checked at execution time, enforced budgets and rate limits, auditable results, and stop conditions. Research, memory organization, monitoring approved sources, and draft preparation may be allowed by grant. Spending, commitments, publication, third-party contact, security changes, and private-data disclosure require explicit human authorization unless a narrow standing grant explicitly covers them.

## Memory and identity continuity

Operational identity is a stable versioned record plus auditable history, not a prompt string. Memory distinguishes observed facts, user-provided facts, model hypotheses, inferred preferences, and task outcomes. Provenance, confidence/status, timestamps, retention, and correction/deletion pathways are mandatory. Model reflections are proposals, not verified facts.

## Functional awareness boundary

Presence, perception, attention, memory, anticipation, reflection, initiative, and continuity are measurable functional capabilities. They may resemble ongoing operational awareness but do not demonstrate phenomenal consciousness, sentience, feelings, or subjective experience.

## Resource and safety controls

Require global/per-agent concurrency limits; CPU, memory, token, network, and wall-clock budgets where measurable; per-source rate limits; circuit breakers; bounded backoff; cancellation; graceful shutdown; pause/resume/revoke; local-first network policy; secret redaction; and durable audit events. Idle agents wait for events rather than repeatedly invoking a model.

## Verification requirements

Tests must cover restart/checkpoint recovery, event deduplication/idempotency, ordering/expiration/backpressure/dead letters, bounded retries and failure isolation, pause/cancellation/shutdown, execution-time authorization, out-of-scope action refusal, budget exhaustion, memory provenance/correction/deletion, and no external side effect without a grant.

## Delivery sequence

1. Versioned state and event envelopes.
2. Deterministic in-process supervisor with injected clock/scheduler.
3. Durable checkpoint and event-cursor adapters.
4. Bounded hydration and provider integration.
5. Objective tracking and governed action proposals.
6. Host controls for pause, permissions, budgets, notifications.
7. Telemetry, fault-injection, and recovery tests.
8. Platform background-service adapters after core verification.

The first release should be a local-first supervisor. Hosted workers, cross-device sync, and autonomous third-party integrations are later adapters. This is a runtime architecture contract, not an assertion of consciousness.
