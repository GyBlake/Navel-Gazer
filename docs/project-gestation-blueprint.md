# Nexus project gestation blueprint

## Purpose

Move the project from a navigable semantic map toward an inhabited, persistent, governed world. This blueprint uses developmental biology as a design lens, not as a claim that software is literally alive.

## Research-derived principles

1. **Self-organization:** early embryonic organization emerges from local interactions and feedback, not a fully pre-drawn assembly sequence. Nexus should therefore define stable contracts and feedback loops between world, agent, identity, memory, and governance services.
2. **Pattern formation:** morphogen gradients encode positional information and help cells interpret local context. Nexus analog: semantic coordinates, domain membership, world-region identity, and policy context must be available as structured signals, not hidden in prompt prose.
3. **Lineage differentiation:** early cell populations specialize while retaining a shared origin. Nexus analog: an agent keeps one stable identity while its contextual roles (companion, assistant, operator) and domain responsibilities specialize. Roles are descriptive; permissions remain separate grants.
4. **Morphogenesis:** patterning and physical organization must develop together. Nexus analog: the 3D world should be generated from semantic topology and stable world IDs, not become an unrelated decorative scene.
5. **Integration and maturation:** functional structures coordinate through exchange, feedback, and support systems. Nexus analog: agents need memory, tools, domain interfaces, resource budgets, observability, and recovery paths before being treated as autonomous operators.
6. **Gestational interface:** the placenta is a temporary, specialized interface that supports exchange of gases, nutrients, waste, and signaling between fetal and maternal systems; it is not the developing organism itself. Nexus analog: a host substrate must provide compute, storage, identity verification, event transport, and controlled tool access through explicit interfaces. Keep the agent's identity and decision process separate from the host services that sustain it. This substrate must monitor resource health and expose failure/recovery signals rather than silently substituting for the agent.
7. **Plasticity with boundaries:** early development can compensate for perturbations, but some decisions become constrained as differentiation proceeds. Nexus analog: agents may evolve roles and request new authority, while every permission change remains explicit, reviewable, revocable, and auditable.

## Developmental phases

| Phase | Biological lens | Nexus deliverable | Exit evidence |
|---|---|---|---|
| 0. Seed | Zygote / initial conditions | Canonical world and identity contracts | Stable IDs, provenance, schema validation |
| 1. Pattern | Axis and positional information | Semantic domains, regions, world graph, policy context | Every world/agent resolves to canonical IDs |
| 2. Differentiation | Lineage specification | Agent lifecycle, contextual roles, permission requests | Roles never imply permissions; transitions tested |
| 3. Morphogenesis | Tissue organization | 3D Nexus Gate, avatar embodiment, portal/world instance | Traversable scene linked to semantic world model |
| 4. Organogenesis | Specialized systems integrate | Memory, agent runtime, tools, social sphere, CinemaSwarm adapter | End-to-end agent task with event provenance |
| 5. Maturation | Growth, regulation, homeostasis | Durable multi-device state, monitoring, recovery, resource governance | Repeatable operations and recovery tests |
| 6. Ecosystem | Organism interacts with environment | Human/agent society, world estates, economy, inter-world travel | Multi-actor scenarios pass security and continuity tests |

The phases are dependency gates, not calendar promises. Some research, testing, and visual prototyping can proceed in parallel, but later phases must not be represented as complete before their dependencies work.

## Architecture rules

- Identity, role, capability, permission, domain, and jurisdiction are separate concepts.
- The same agent identity can occupy multiple contexts without becoming a new agent.
- A role label never authorizes a tool or resource.
- Authority is scoped by domain, resource, action, and (when applicable) expiry.
- Permission requests are proposals. Approval is a separate host-mediated event.
- Runtime authorization is evaluated at the point of action; stale UI state is not authority.
- Revocation takes effect on the next authorization decision.
- World generation is a versioned data handoff. A seed is not executable authority.
- The 3D renderer consumes canonical world/region IDs and returns interaction events; it does not own semantic truth.
- Local browser persistence is a prototype convenience, not cross-device continuity or a server-authoritative record.
- Audit history records state transitions, permission decisions, world transitions, and provenance without indiscriminately storing secrets.

## First living vertical slice

1. A visitor creates or selects an avatar with a stable identity.
2. The visitor instantiates an agent from a versioned profile.
3. The agent enters GENESIS and INCUBATING; its domain and contextual roles are visible.
4. The agent requests one narrow permission for a specific domain/resource/action.
5. A host-mediated approval records the approver and approval reference.
6. The agent completes review and becomes ACTIVE.
7. The agent enters the 3D Nexus Gate and appears in its authorized home domain.
8. The agent proposes and executes one bounded task through the governed tool router.
9. The runtime records the result and provenance; the visitor can inspect the permission and action history.
10. The visitor revokes the grant and confirms the next attempted action is denied.

## Explicit non-goals for this stage

- No unrestricted autonomous shell or arbitrary code execution.
- No self-granted authority, self-approval, or privilege escalation.
- No claim of consciousness, biological life, or human-equivalent agency.
- No production multiplayer or server-authoritative economy until identity, persistence, and synchronization are implemented.
- No claim of a live CinemaSwarm connection until its importer acknowledges the versioned world seed.

## Research references

- Kicheva, A. & Briscoe, J. (2023), *Control of Tissue Development by Morphogens*, Annual Review of Cell and Developmental Biology 39:91–121. https://doi.org/10.1146/annurev-cellbio-020823-011522
- *Principles of Self-Organization of the Mammalian Embryo* (2020), Cell 183(6):1467–1478. https://doi.org/10.1016/j.cell.2020.11.003
- *Biophysical Models of Early Mammalian Embryogenesis* (2023), Developmental Cell. https://pmc.ncbi.nlm.nih.gov/articles/PMC9860129/
- NIST, *Artificial Intelligence Risk Management Framework (AI RMF 1.0)* (2023). https://doi.org/10.6028/NIST.AI.100-1
- NIST, *Zero Trust Architecture*, SP 800-207 (2020). https://doi.org/10.6028/NIST.SP.800-207
