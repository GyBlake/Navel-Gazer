# Agent lifecycle and domain governance

## Contract

An agent is a persistent identity with a lifecycle. Contextual roles describe how it participates; they do not grant authority. Domain identifies the area of operation. Jurisdiction is the bounded set of domain/resource/action combinations the agent may access. Permission grants are explicit, time-aware, revocable records.

## Lifecycle

`GENESIS → INCUBATING → REVIEW → ACTIVE`

Additional paths:

- INCUBATING → DORMANT or RETIRED
- REVIEW → INCUBATING, SUSPENDED, or RETIRED
- ACTIVE → DORMANT, REVIEW, or SUSPENDED
- DORMANT → INCUBATING or RETIRED
- SUSPENDED → REVIEW or RETIRED
- RETIRED is terminal

Activation requires an external approval reference. The lifecycle module records that reference but does not authenticate the approver. The host application must bind it to a verified principal and approval record.

## Authority model

A permission grant is exact-match on:

- `domainId`
- `resource`
- `action`

A grant may expire and may be revoked. Authorization is denied unless the agent is ACTIVE and a matching, unexpired, unrevoked grant exists. Leaving ACTIVE automatically revokes all currently active grants, so suspension, dormancy, or review cannot silently restore stale authority after reactivation. Wildcards and implicit inheritance are intentionally absent in this first version.

The permission request workflow is:

1. Agent or host creates a pending request with a stated purpose.
2. A separate authority reviews the request.
3. Approval creates a scoped grant and audit event, or denial records a decision.
4. Revocation records who revoked the grant and why.
5. The runtime checks the grant at action time.

An agent cannot approve its own permission request. A role such as `companion`, `assistant`, or `operator` is not a permission.

## Module boundary and limitations

`src/agent-lifecycle.mjs` is a deterministic, in-memory state-transition and policy primitive. It is not a secure identity provider, durable database, distributed authorization service, process sandbox, or background agent runtime. The host must authenticate actors, persist records transactionally, protect audit history, enforce resource budgets, and call authorization immediately before consequential actions. The current browser-world localStorage is not a substitute for these controls.

## Verification

Run `node --test tests/agent-lifecycle.test.mjs`.

The tests cover valid and invalid transitions, activation evidence, role/permission separation, self-approval rejection, exact domain/resource/action matching, expiry, revocation, terminal retirement, duplicate requests, and audit revisions.
