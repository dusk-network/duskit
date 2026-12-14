import type { TabItem } from "../__shared__/types.js";

export function createReactiveItems(initial: TabItem[] = []) {
  const items = $state<TabItem[]>(initial);

  return items;
}
