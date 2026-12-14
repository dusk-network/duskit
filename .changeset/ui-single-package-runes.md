---
"@duskit/ui": major
---

Merge `@duskit/components` and the utility packages into `@duskit/ui`, and rewrite the components with Svelte 5 runes and TypeScript.

Migrating from `@duskit/components` 5 and the `@duskit/*` utilities:

- Import the components, `notifier`, `observeResize` and the notification helpers from `@duskit/ui`. The utilities are under entry points named after their old packages: `@duskit/date` becomes `@duskit/ui/date`, and the same goes for `encoding`, `error`, `http`, `icons`, `math`, `promise`, `string`, `svelte-actions`, `svelte-stores` and `test-helpers`.
- The package is published built, with type definitions generated from the sources: `@duskit/*` packages no longer need to be inlined in Vitest.
- `@duskit/css` `^3.0.0` and `svelte` `^5.19.0` are required peer dependencies.
- Component events are callback props that receive the former event detail: `on:change={(e) => use(e.detail)}` becomes `onchange={use}` (`oncancel`, `onchange`, `onclose`, `oncloserequest`, `onclosing`, `ondismiss`, `onerror`, `onmarkasread`, `onopen`, `onopening`, `onsort`). DOM events are forwarded through the standard attributes, `onclick` instead of `on:click`.
- Slots are snippets: the default slot is `children`, and the named ones are `header`, `footer` (`Card`), `pendingContent`, `successContent`, `errorContent`, `errorExtraContent` and `errorActions` (`Suspense`). Slot props are snippet parameters.
- `NotificationPanel`'s `open` prop is now one-way instead of bindable; migrate `bind:open` to `{open}` with `oncloserequest`.
- `className` accepts any Svelte `ClassValue`, and the `ControlledHtmlAttributes` type is replaced by `ElementProps`. Props types are no longer exported one by one, use `ComponentProps<typeof Component>`; the types of `Button`, `Heading`, `Suspense`, `Table`, `Textbox`, `NotificationFeed` and `NotificationPanel` that describe more than props are still exported. Removed internal/legacy utility types `NotificationBase`, `NativeEventKeys`, `CreateRenderer`, `SvelteComponentConstructor`, and `SlotContentProps`.
- The `as` prop of `Card`, `MiddleEllipsis` and `Suspense` no longer narrows the type of the rest attributes and of `getRootElement`.
- The rows of a sorted `Table` follow the `data` prop when it changes, instead of keeping the rows it had when the sort was applied.
- `@duskit/ui/test-helpers` builds content with the `textSnippet` and `htmlSnippet` functions in place of the `SlotContent` component.
- `ToastContainer` can be rendered on the server: it used to call `cancelAnimationFrame` there.
