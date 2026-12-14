---
"@duskit/css": major
---

Add the UI primitives: plain classes for buttons, fields, cards, groups, key-value lists, data rows, status badges and the test network strip.

- `@duskit/css/primitives.css` is a self-contained entry point with the tokens and all the primitives, without reset, base element rules or font faces. `@duskit/css/primitives/*` exposes the single primitives, which the `@duskit/ui` components are built on.
- New tokens: the `--violet-50`, `--violet-300`, `--violet-600` and `--violet-950` colours, `--testnet-subtle-color` and `--on-testnet-subtle-color` in both themes, the `--feedback-testnet-*` contract and `--layout-muted-text-color`.
- Removed the tokens that no component or application used: `--size-px-1`, `--size-px-2`, `--size-px-3`, `--size-px-4`, `--size-px-8`, `--size-px-16`, `--feedback-label-text-*`, `--feedback-indicator-alert-*` and `--layout-title-text-*`.
