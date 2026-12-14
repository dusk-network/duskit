import { get, type Readable, type Unsubscriber } from "svelte/store";

/**
 * Subscribes to any Svelte store and executes a handler
 * function whenever the store's value changes.
 * The handler receives the previous and current values
 * as separate arguments.
 *
 * Uses the `SameValueZero` comparison to determine if
 * the store value has changed.
 *
 * @see [SameValueZero comparison](https://262.ecma-international.org/#sec-samevaluezero)
 */
export function onStoreChange<T>(
  store: Readable<T>,
  handler: (prev: T, curr: T) => void,
): Unsubscriber {
  let previous = get(store);

  return store.subscribe((current) => {
    // SameValueZero
    if (!Object.is(current, previous) && current !== previous) {
      handler(previous, current);
      previous = current;
    }
  });
}
