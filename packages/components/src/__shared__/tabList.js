/** @typedef {import("../tabs/Tabs").TabsProps["items"]} TabItems */

/**
 * @param {string} key
 * @param {number} currentIndex
 * @param {number} itemCount
 */
function getNavigationIndex(key, currentIndex, itemCount) {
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

/** @type {(items: TabItems, id: string | undefined) => boolean} */
export const hasTab = (items, id) => items.some((item) => item.id === id);

/** @type {(items: TabItems, selectedTab: string | undefined) => string | undefined} */
export const getTabStop = (items, selectedTab) =>
  hasTab(items, selectedTab) ? selectedTab : items[0]?.id;

/** @type {(event: FocusEvent & { currentTarget: Element }) => boolean} */
export const isLeavingTabList = ({ currentTarget, relatedTarget }) =>
  !(relatedTarget instanceof Node && currentTarget.contains(relatedTarget));

/**
 * Enter and Space activate the tab, the arrows, Home and End move the focus.
 *
 * @template {KeyboardEvent & { currentTarget: HTMLLIElement }} E
 * @param {E} event
 * @param {TabItems} items
 * @param {(event: E) => void} activate
 * @param {(id: string) => void} setFocusableTab
 */
export function handleTabListKeyDown(event, items, activate, setFocusableTab) {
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
    /** @type {HTMLLIElement | undefined} */ (
      tab.parentElement?.children[newIndex]
    )?.focus();
  }
}
