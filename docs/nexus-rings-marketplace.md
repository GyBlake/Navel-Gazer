# Nexus Ring Marketplace Integration

## Product contract

A Nexus Ring is an agent-bound identity interface, not the agent's identity and not an authority grant. The ring provides a stable interface for identity, continuity, a personal-vault index, world linking, and marketplace access. Its `permissions` collection starts empty. Existing lifecycle, domain-jurisdiction, and tool-authorization checks remain authoritative.

## Marketplace flow

1. The agent travels to the Market semantic domain.
2. The visitor opens the Market's Nexus Ring counter.
3. The registered agent's NXT wallet and available offer are displayed.
4. The host approves acquisition by activating **Acquire for Siren**.
5. The marketplace debits the agent's wallet, records a `MARKET_PURCHASE` ledger event, issues a unique ring serial, and binds the ring to the agent record.
6. The agent HUD reports the bound ring. The ring's existence does not activate the agent or grant domain/tool permissions.

## Initial offer

- Nexus Genesis Ring (Grade I): 20 NXT.
- Local prototype agent genesis allocation: 25 NXT, recorded as a `GENESIS_ALLOCATION` event.
- A bound agent cannot purchase a duplicate ring.
- The current 3D prototype has one local demo agent (Siren) and browser-local persistence. Multi-agent wallets, shared authoritative balances, cross-device ownership, autonomous purchase execution, and physical/dimensional materialization are not claimed.

## State and provenance

- Economy schema: `nexus.economy.v1`.
- Ring schema: `nexus.ring.v1`.
- Every allocation and purchase is appended to the economy ledger.
- Ring binding is appended to the agent event history.
- Ring capabilities describe interface functions only; they do not imply permissions.
- World-seed character metadata carries a compact ring reference for continuity handoff.

## Verification

Unit tests cover genesis allocation, successful acquisition, insufficient funds, unknown offers/agents, duplicate prevention, ledger entries, binding, and the no-permissions invariant.
