<svelte:options immutable={true} />

<script>
  /** @typedef {import("./Tabs").TabsProps} TabsProps */

  import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";
  import { createEventDispatcher, onMount } from "svelte";
  import { writable } from "svelte/store";

  import { makeClassName } from "@duskit/string";

  import observeResize from "../__shared__/observeResize";

  import { Button, Icon } from "../..";
  import getTabNavigationIndex from "../__shared__/getTabNavigationIndex";

  import "./Tabs.css";

  /** @type {TabsProps["className"]} */
  export let className = undefined;

  /** @type {TabsProps["items"]} */
  export let items;

  /** @type {TabsProps["selectedTab"]} */
  export let selectedTab = undefined;

  /** @type {HTMLDivElement} */
  let rootElement;

  export const getRootElement = () => rootElement;

  /** @type {number} */
  let rafID = 0;

  /** @type {HTMLUListElement} */
  let tabsList;

  /** @type {string | undefined} */
  let focusableTab;

  /** @type {string | undefined} */
  let internalSelectedTab;

  const dispatch = createEventDispatcher();

  const scrollStatus = writable({
    canScroll: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  /** @type {ScrollIntoViewOptions} */
  const smoothScrollOptions = {
    behavior: "smooth",
    block: "nearest",
    inline: "nearest",
  };

  /** @param {"left" | "right"} side */
  function isTabSideVisible(side) {
    const tabsListRect = tabsList.getBoundingClientRect();
    const tolerance = 5;

    /** @param {HTMLLIElement} tab */
    return (tab) => {
      const tabRect = tab.getBoundingClientRect();

      return side === "left"
        ? tabRect.left >= tabsListRect.left - tolerance
        : tabRect.right <= tabsListRect.right + tolerance;
    };
  }

  /** @type {import("svelte/elements").MouseEventHandler<HTMLButtonElement>} */
  function handleScrollButtonClick(event) {
    /** @type {NodeListOf<HTMLLIElement>} */
    const tabs = tabsList.querySelectorAll("[role='tab']");
    const step = event.currentTarget.matches(
      ".dusk-tab-scroll-button:first-of-type",
    )
      ? -1
      : 1;
    const isTabFullyVisible = isTabSideVisible(step === 1 ? "right" : "left");

    let loops = tabs.length;
    let idx = step === 1 ? 0 : loops - 1;

    for (; loops--; idx += step) {
      if (!isTabFullyVisible(tabs[idx])) {
        tabs[idx].scrollIntoView(smoothScrollOptions);
        break;
      }
    }
  }

  /** @type {import("svelte/elements").MouseEventHandler<HTMLButtonElement>} */
  function handleScrollButtonMouseDown(event) {
    if (event.buttons === 1) {
      const amount = event.currentTarget.matches(
        ".dusk-tab-scroll-button:first-of-type",
      )
        ? -5
        : 5;

      keepScrollingTabsBy(amount);
    }
  }

  /** @type {import("svelte/elements").MouseEventHandler<HTMLButtonElement>} */
  function handleScrollButtonMouseUp() {
    cancelAnimationFrame(rafID);
  }

  /** @type {import("svelte/elements").EventHandler<Event, HTMLLIElement>} */
  function handleTabClick(event) {
    const clickedID = event.currentTarget.dataset.tabid;

    if (selectedTab !== clickedID) {
      selectedTab = clickedID;
      dispatch("change", clickedID);
    }
  }

  /** @type {import("svelte/elements").FocusEventHandler<HTMLLIElement>} */
  function handleTabFocusin(event) {
    focusableTab = event.currentTarget.dataset.tabid;
    event.currentTarget.scrollIntoView(smoothScrollOptions);
  }

  /** @type {import("svelte/elements").FocusEventHandler<HTMLUListElement>} */
  function handleTabsFocusout(event) {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }

    focusableTab = items.some((item) => item.id === selectedTab)
      ? selectedTab
      : items[0]?.id;
  }

  /** @type {import("svelte/elements").KeyboardEventHandler<HTMLLIElement>} */
  function handleTabKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      handleTabClick(event);

      return;
    }

    const currentIndex = items.findIndex(
      (item) => item.id === event.currentTarget.dataset.tabid,
    );
    const newIndex = getTabNavigationIndex(
      event.key,
      currentIndex,
      items.length,
    );

    if (newIndex === undefined) {
      return;
    }

    event.preventDefault();

    if (newIndex !== currentIndex) {
      focusableTab = items[newIndex].id;
      /** @type {HTMLLIElement | undefined} */ (
        tabsList.children[newIndex]
      )?.focus();
    }
  }

  /** @param {number} amount */
  function keepScrollingTabsBy(amount) {
    const { canScrollLeft, canScrollRight } = $scrollStatus;

    tabsList.scrollBy(amount, 0);

    if ((canScrollLeft && amount < 0) || (canScrollRight && amount > 0)) {
      rafID = requestAnimationFrame(() => keepScrollingTabsBy(amount));
    }
  }

  function updateScrollStatus() {
    const { clientWidth = 0, scrollLeft = 0, scrollWidth = 0 } = tabsList;

    const canScroll = scrollWidth > clientWidth;
    const maxScroll = scrollWidth - clientWidth;

    scrollStatus.set({
      canScroll,
      canScrollLeft: canScroll && scrollLeft > 0,
      canScrollRight: canScroll && scrollLeft < maxScroll,
    });
  }

  onMount(() => {
    tabsList.scrollTo(0, 0);

    return observeResize(tabsList, () => {
      const selectedIndex = items.findIndex((item) => item.id === selectedTab);
      const tab = /** @type {HTMLLIElement | undefined} */ (
        tabsList.children[selectedIndex]
      );

      tab &&
        tab.scrollIntoView({
          behavior: "instant",
          block: "nearest",
          inline: "nearest",
        });

      updateScrollStatus();
    });
  });

  $: ({ canScroll, canScrollLeft, canScrollRight } = $scrollStatus);
  $: {
    const isValidSelectedTab =
      selectedTab && items.some((item) => item.id === selectedTab);
    const hasFocusWithin = tabsList?.contains(document.activeElement) ?? false;
    const fallbackTabId = items[0]?.id;

    if (selectedTab !== internalSelectedTab) {
      internalSelectedTab = selectedTab;

      if (!hasFocusWithin || !items.some((item) => item.id === focusableTab)) {
        focusableTab = isValidSelectedTab ? selectedTab : fallbackTabId;
      }
    } else if (!items.some((item) => item.id === focusableTab)) {
      focusableTab = fallbackTabId;
    }
  }
  $: classes = makeClassName(["dusk-tabs", className]);
  $: scrollBtnsClasses = makeClassName({
    "dusk-tab-scroll-button": true,
    "dusk-tab-scroll-button--hidden": !canScroll,
  });
</script>

<div bind:this={rootElement} {...$$restProps} class={classes}>
  <Button
    className={scrollBtnsClasses}
    disabled={!canScrollLeft}
    icon={{ path: mdiChevronLeft }}
    on:click={handleScrollButtonClick}
    on:mousedown={handleScrollButtonMouseDown}
    on:mouseup={handleScrollButtonMouseUp}
    tabindex={-1}
    variant="naked"
  />
  <ul
    bind:this={tabsList}
    class="dusk-tabs-list"
    on:focusout={handleTabsFocusout}
    on:scroll={updateScrollStatus}
    role="tablist"
  >
    {#each items as item (item.id)}
      {@const { icon, id, label } = item}
      <li
        aria-selected={id === selectedTab}
        class="dusk-tab-item"
        class:dusk-tab-item--selected={id === selectedTab}
        data-tabid={id}
        on:click={handleTabClick}
        on:focusin={handleTabFocusin}
        on:keydown={handleTabKeyDown}
        role="tab"
        tabindex={id === focusableTab ? 0 : -1}
      >
        {#if icon?.position === "after"}
          {#if label}
            <span class="dusk-tab-label">{label}</span>
          {/if}
          <Icon path={icon.path} />
        {:else if icon}
          <Icon path={icon.path} />
          {#if label}
            <span class="dusk-tab-label">{label}</span>
          {/if}
        {:else}
          <span class="dusk-tab-label">{label ?? id}</span>
        {/if}
      </li>
    {/each}
  </ul>
  <Button
    className={scrollBtnsClasses}
    disabled={!canScrollRight}
    icon={{ path: mdiChevronRight }}
    on:click={handleScrollButtonClick}
    on:mousedown={handleScrollButtonMouseDown}
    on:mouseup={handleScrollButtonMouseUp}
    tabindex={-1}
    variant="naked"
  />
</div>
