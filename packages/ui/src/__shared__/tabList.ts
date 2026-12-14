import type { TabItem } from "./types.js";

function getNavigationIndex(
  key: string,
  currentIndex: number,
  itemCount: number,
) {
  switch (key) {
    case "ArrowLeft":
      return currentIndex > 0 ? currentIndex - 1 : itemCount - 1;
    case "ArrowRight":
      return currentIndex < itemCount - 1 ? currentIndex + 1 : 0;
    case "Home":
      return 0;
    case "End":
      return itemCount - 1;
    default:
      return undefined;
  }
}

export const hasTab = (items: TabItem[], id: string | undefined): boolean =>
  items.some((item) => item.id === id);

export const getTabStop = (
  items: TabItem[],
  selectedTab: string | undefined,
): string | undefined =>
  hasTab(items, selectedTab) ? selectedTab : items[0]?.id;

export const isLeavingTabList = ({
  currentTarget,
  relatedTarget,
}: FocusEvent & { currentTarget: Element }): boolean =>
  !(relatedTarget instanceof Node && currentTarget.contains(relatedTarget));

/**
 * Enter and Space activate the tab, the arrows, Home and End move the focus.
 */
export function handleTabListKeyDown<
  E extends KeyboardEvent & { currentTarget: HTMLLIElement },
>(
  event: E,
  items: TabItem[],
  activate: (event: E) => void,
  setFocusableTab: (id: string) => void,
) {
  const { currentTarget: tab, key } = event;

  if (key === "Enter" || key === " ") {
    event.preventDefault();
    activate(event);

    return;
  }

  const currentIndex = items.findIndex((item) => item.id === tab.dataset.tabid);
  const newIndex = getNavigationIndex(key, currentIndex, items.length);

  if (newIndex === undefined) {
    return;
  }

  event.preventDefault();

  if (newIndex !== currentIndex) {
    setFocusableTab(items[newIndex].id);
    (
      tab.parentElement?.children[newIndex] as HTMLLIElement | undefined
    )?.focus();
  }
}
