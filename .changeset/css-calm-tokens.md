---
"@duskit/css": minor
---

Add the calm tokens that the Dusk apps define for themselves, so they can drop their local copies.

- Motion, in the theme: `--motion-fast` (120ms) for feedback and every exit, `--motion-base` (200ms) for what arrives or opens, and the `--motion-ease` and `--motion-ease-exit` curves.
- Subtle text, the third strength after the default and the muted one: `--text-subtle-color` in both themes, on the new `--grey-600` and `--grey-400` primitives, and its `--layout-subtle-text-color` contract. It keeps 4.5:1 on every surface and on valid and invalid fields.
- Translucent hairlines over any surface: `--layout-boundary-hairline-color` and `--layout-boundary-hairline-strong-color`.
- A monospace option for data labels, as small capitals a little apart: `--display-label-mono-text-family`, `--display-label-mono-text-size` and `--display-label-mono-text-letter-spacing`, on the new `--text-body-xs` size and `--size-optical-11` primitive.
- `--mono-font-family` falls back to the system monospace fonts before the generic `monospace`.
