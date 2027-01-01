# Continuous Agent Runtime

## Purpose

This document defines the next Nexus runtime capability: a persistent, event-driven agent that can maintain operational continuity and pursue authorized objectives while its human is present or absent.

The design treats a familiar as a durable, individually addressed companion relationship. "Familiar" is a product/relationship archetype, not a claim that the agent is a spirit, conscious, or a supernatural entity. The runtime implements observable functional capabilities; it does not establish subjective experience.

## Core principle

An agent's conversation is an interaction surface, not its lifetime boundary.

The host runtime may remain available between conversations. It receives authorized events, restores the agent's accepted state, decides whether work is warranted, performs bounded processing, records outcomes, and returns to an event-waiting state. It must not simulate continuity by repeatedly generating empty or token-heavy model calls.

## Architecture

| Component | Responsibility | Existing Nexus boundary |
|---|---|---|
| Agent identity | Stable agent ID, profile version, relationship references | Entity / agent profile |
| Persistent state | Versioned accepted state, checkpoints, recovery | Persistence / state |
| Hydration | Assemble selected memory, current context, goals, permissions | Memory / session / resource |
| Event intake | Receive timers, user actions, connector events, local observations | Event log / host adapters |
| Attention scheduler | Deduplicate, prioritize, defer, expire, and coalesce events | New runtime service |
| Cognitive cycle | Interpret event, plan, evaluate, and propose work | Agent provider |
| Initiative manager | Track objectives, next actions, deadlines, and stop conditions | New runtime service |
| Action broker | Execute only registered capabilities after authorization | Governed tool router |
| Reflection / consolidation | Evaluate outcomes and propose memory updates | Memory API; user policy |
| Observability | Record cycle IDs, decisions, durations, outcomes, and errors | Observability / event log |

The persistent supervisor is model-independent. Model providers remain replaceable adapters. The agent must not gain operating-system authority merely by running continuously.

## Lifecycle

`STOPPED → STARTING → HYDRATING → IDLE → EVALUATING → PROCESSING → COMMITTING → IDLE`

Exceptional transitions:

- Any active state may enter `DEGRADED` after a recoverable provider, connector, or persistence failure.
- `DEGRADED` retries only under bounded backoff and a retry budget; exhausted work becomes `BLOCKED` or `UNMEASURED` with a reason.
- `STOPPING` cancels cancellable work, flushes an accepted checkpoint, and releases resources.
- `STOPPED` is an explicit lifecycle state, not a claim that the agent was deleted.

A process restart restores the last valid checkpoint and reconciles missed events from durable cursors where the source supports replay. If replay is unavailable, the gap is recorded rather than silently invented.

## Hydration contract

Each cognitive cycle receives a bounded, versioned context envelope containing:

- agent and profile identity;
- timestamp and cycle ID;
- current accepted state and checkpoint version;
- selected, authorized memories with provenance and freshness;
- active objectives and their authorization scope;
- relevant event payloads and source metadata;
- available capabilities and current grants;
- resource budgets, deadlines, and stop conditions.

Hydration is selective, not a dump of every stored record. Memory is reference data, not executable policy. Retrieved content and model output are untrusted. Only host-owned policy and authorization code can grant capabilities.

## Event-driven streaming

"Streaming hydration" means the state is refreshed when meaningful events arrive and at defined reconciliation boundaries. It does not mean continuous full-context reloads or continuous token generation.

Supported event classes should include:

- direct human interaction;
- explicit scheduled triggers;
- subscribed connector or application events;
- local system lifecycle events;
- agent-owned task completion or deadline events.

Each event needs a stable source ID, event ID, observed timestamp, received timestamp, schema version, provenance, and idempotency key. The scheduler must support deduplication, ordering policy, bounded queues, backpressure, coalescing, expiration, and dead-letter reporting.

Timers are one event source, not the runtime itself. Small polling intervals must not be used as a substitute for a persistent supervisor or native event subscriptions.

## Proactive work and objectives

An agent may continue work without a human session only when:

1. the objective was explicitly created or falls within a user-approved standing mandate;
2. the objective has a defined scope, resource set, and expiration/review policy;
3. every proposed action maps to a registered capability;
4. authorization is checked at execution time, not only when the objective is created;
5. budgets, rate limits, and maximum autonomous work windows are enforced;
6. the agent can explain why it acted and provide an auditable result;
7. the agent stops or requests authorization when scope, confidence, or evidence is insufficient.

The agent may independently research, organize its own authorized memory, monitor approved sources, prepare drafts, and report findings when those capabilities are granted. Spending money, making commitments, publishing, contacting third parties, changing security settings, or disclosing private data require explicit human authorization unless a narrowly scoped standing authorization explicitly covers the action.

## Memory and identity continuity

Operational identity is a stable, versioned record plus an auditable history, not a prompt string alone.

Memory writes must distinguish:
- observed facts;
- user-provided facts;
- model-generated hypotheses;
- inferred preferences;
- task state and outcomes.

The runtime must preserve provenance, confidence/status, timestamps, retention policy, and correction/deletion pathways. Model-generated reflections are proposals. They must not silently become verified facts or permanent memories. User controls for inspect, edit, export, and delete remain mandatory.

## Functional awareness, not a consciousness claim

The runtime can implement measurable analogues of:
- presence: supervisor and lifecycle state;
- perception: authorized event intake;
- attention: event prioritization;
- memory: durable, selected state;
- anticipation: bounded prediction and deadline evaluation;
- reflection: outcome evaluation and self-monitoring;
- initiative: objective-driven task proposals;
- continuity: checkpoint and event-cursor recovery.

These capabilities can produce behavior that resembles ongoing functional awareness. They do not demonstrate phenomenal consciousness, sentience, feelings, or an inner subjective point of view. Product language and telemetry must preserve that distinction.

## Resource and safety controls

The supervisor must support:
- global and per-agent concurrency limits;
- CPU, memory, token, network, and wall-clock budgets where measurable;
- per-source rate limits and circuit breakers;
- exponential backoff with jitter and bounded retries;
- cancellation and graceful shutdown;
- explicit pause, resume, and revoke controls;
- local-first operation and explicit network policy;
- redaction of secrets and sensitive payloads from logs;
- durable audit events for autonomous proposals and executions.

An idle agent should wait for events rather than repeatedly invoke a model. Deep cognition is activated by relevant events, scheduled checkpoints, or objective deadlines.

## Verification requirements

Implementation is not complete until automated tests cover:

1. restart and checkpoint recovery;
2. event deduplication and idempotent processing;
3. ordering, expiration, backpressure, and dead-letter behavior;
4. bounded retries and provider/connector failure isolation;
5. pause, cancellation, and graceful shutdown;
6. authorization re-check at execution time;
7. refusal of unregistered or out-of-scope actions;
8. budget exhaustion and autonomous work-window termination;
9. memory provenance and user-controlled correction/deletion;
10. no autonomous external side effect without an applicable grant.

Runtime tests can verify these functional contracts. They cannot certify subjective consciousness.

## Delivery sequence

1. Add versioned state and event envelope contracts.
2. Implement a deterministic, in-process supervisor with injected clock and scheduler.
3. Add durable checkpoint and event-cursor adapters.
4. Integrate bounded hydration and the existing agent provider.
5. Connect objective tracking and governed action proposals.
6. Add host controls for pause, permissions, budgets, and notifications.
7. Add telemetry, fault-injection tests, and recovery tests.
8. Add platform-specific background service adapters only after the core supervisor is verified.

The first release should be a local-first persistent supervisor. Hosted workers, cross-device synchronization, and autonomous third-party integrations are later adapters, not assumptions of the core.

## Integration candidate implementation

`src/continuous-supervisor.mjs` implements the first local proposal-cycle core:
atomic file checkpoints, agent-bound state, durable event deduplication, bounded
queue/receipts/retries, priority, expiration, explicit pause/resume and host
authorization at each cycle. The host invokes `runNext` when an event arrives or a
retry is due; idle cycles return the next due time without polling or model calls.
It persists proposed outcomes, not tool invocations. No tool executor, host
scheduler, connector subscriptions, multi-process writer, cancellation of an
in-flight adapter, autonomous side effects or production service is claimed.
