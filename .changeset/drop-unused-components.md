---
"@duskit/components": major
---

Remove the unused `DeterministicIdProvider` and `ResizeAware` components. Use `observeResize` in place of `ResizeAware`. Removing `DeterministicIdProvider` drops opt-in deterministic SSR hydration IDs; generated component IDs now always use random UUIDs (matching prior provider-free behavior).
