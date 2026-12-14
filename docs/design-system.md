# Navel Gazer Experience System

Status: initial implementation, 2026-12-14.

## Design intent

The interface should feel calm, spatially coherent, and personal. It should communicate agency and continuity without exposing runtime architecture, service names, endpoints, executable paths, transport protocols, or internal verification machinery during ordinary use.

## Visual language: Origin / Orbit / Clarity

- **Origin:** a restrained navel/orbit motif communicates orientation and return to a stable starting point.
- **Orbit:** repeated radii, soft radial lighting, and consistent spacing create visual continuity between the workspace and Life Navigation.
- **Clarity:** strong type hierarchy, generous whitespace, concise labels, and visible focus states keep the interface understandable.

## Tokens

| Token | Value | Use |
|---|---|---|
| Background | #0d1514 | Main canvas |
| Panel | #14211e | Primary surfaces |
| Elevated panel | #1b2c27 | Secondary surfaces |
| Text | #f3f0e7 | Primary copy |
| Muted text | #b0b9ae | Supporting copy |
| Emerald | #9bd5b4 | Positive action and progress |
| Pearl green | #c0e8cb | Emphasis |
| Warm gold | #d7b978 | Identity and navigation accent |
| Border | rgba(225,213,178,.16) | Separation |

Use the system font stack. Do not add remote font dependencies or tracking scripts.

## Navigation model

Ordinary user navigation:
1. Conversations and new conversation
2. Life Navigation
3. Memory
4. Preferences

Advanced tool administration and diagnostics are not part of ordinary navigation. Engine-specific controls remain hidden from the default preference experience. Do not remove the underlying governed runtime or authorization controls to achieve this presentation.

## Interaction principles

- Preserve keyboard navigation and visible focus.
- Respect the reduced-motion preference.
- Keep confirmation before memory writes, deletions, goal creation, and milestone completion.
- Use direct language, not internal service names.
- Explain failures in terms of the user's next useful action.
- Never imply that user-confirmed progress is independently verified.
- Keep privacy and consent controls understandable and discoverable.

## Responsive behavior

- Desktop: persistent navigation rail and centered work area.
- Tablet: compact navigation and stacked suggestion cards.
- Mobile: compact top navigation, stacked content, and full-width form controls.
- Avoid horizontal overflow at 320 CSS pixels.
