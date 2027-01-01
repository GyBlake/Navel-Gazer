# User Interface Acceptance Rubric

Score each criterion 0–2: 0 = absent or broken, 1 = partial, 2 = meets acceptance. A release candidate requires no critical accessibility/privacy failures and at least 16/20 overall.

| Criterion | Acceptance standard |
|---|---|
| Navigation clarity | Primary destinations are understandable without knowing implementation terminology. |
| Visual hierarchy | One clear primary action per view; headings, supporting text, and actions are visually distinct. |
| Consistency | Workspace and Life Navigation share tokens, surfaces, spacing, and interaction states. |
| Responsive layout | No horizontal overflow; navigation and forms remain usable on narrow screens. |
| Keyboard access | All actions are keyboard reachable and focus is clearly visible. |
| Reduced motion | Nonessential motion is removed when the user requests reduced motion. |
| Contrast | Text and controls meet WCAG 2.2 AA contrast targets where applicable. |
| Privacy boundary | Ordinary screens do not expose endpoints, process commands, transport names, internal logs, or backend configuration. |
| Consent | Memory, destructive actions, and milestone completion retain explicit confirmation. |
| Epistemic clarity | User-confirmed, system-observed, and independently verified states are never conflated. |

## Release gates

1. Automated unit and integration tests pass on Node.js 24 or newer.
2. HTML and JavaScript module syntax checks pass.
3. Keyboard-only review covers all primary destinations and forms.
4. Responsive review covers 320, 375, 768, and 1440 CSS pixel widths.
5. Reduced-motion and focus-visible states are inspected.
6. No internal endpoint, command path, tool transport, or raw diagnostic content appears in ordinary user navigation.
7. Veridex receipts preserve PASS, FAIL, UNMEASURED, BLOCKED, and INCONCLUSIVE distinctions.
8. Any criterion not tested is marked UNMEASURED, never PASS.
