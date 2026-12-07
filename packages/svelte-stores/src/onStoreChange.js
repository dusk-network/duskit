import { get } from "svelte/store";

/** @type {import("..").onStoreChange} */
function onStoreChange(store, handler) {
  let previous = get(store);

  return store.subscribe((current) => {
    // SameValueZero
    if (!Object.is(current, previous) && current !== previous) {
      handler(previous, current);
      previous = current;
    }
  });
}

export default onStoreChange;
