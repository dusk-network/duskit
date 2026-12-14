<script lang="ts">
  import { mdiChevronLeft, mdiChevronRight } from "@mdi/js";
  import { onMount, untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import IconText from "../__shared__/IconText.svelte";
  import { observeResize } from "../__shared__/observeResize.js";
  import {
    getTabStop,
    handleTabListKeyDown,
    hasTab,
    isLeavingTabList,
  } from "../__shared__/tabList.js";
  import type { ElementProps, TabItem } from "../__shared__/types.js";
  import Button from "../button/Button.svelte";

  import "./Tabs.css";

  type ButtonEvent = MouseEvent & { currentTarget: HTMLButtonElement };
  type TabEvent<E extends Event = Event> = E & { currentTarget: HTMLLIElement };

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "onchange"
  > {
    items: TabItem[];
    /** Called with the id of the newly selected tab. */
    onchange?: (selectedTab: string) => void;
    selectedTab?: string;
  }

  let {
    className,
    items,
    onchange,
    selectedTab = $bindable(),
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  let rafID = 0;
  let tabsList: HTMLUListElement;
  let activeTabStop: string | undefined = $state();
  let previousSelectedTab: string | undefined;
  const focusableTab = $derived(
    hasTab(items, activeTabStop)
      ? activeTabStop
      : getTabStop(items, selectedTab),
  );
  let scrollStatus = $state.raw({
    canScroll: false,
    canScrollLeft: false,
    canScrollRight: false,
  });

  const smoothScrollOptions: ScrollIntoViewOptions = {
    behavior: "smooth",
    block: "nearest",
    inline: "nearest",
  };

  /** The first scroll button scrolls backwards, the other one forwards. */
  const getScrollDirection = (button: HTMLButtonElement) =>
    button.matches(".dusk-tab-scroll-button:first-of-type") ? -1 : 1;

  function isTabSideVisible(side: "left" | "right") {
    const tabsListRect = tabsList.getBoundingClientRect();
    const tolerance = 5;

    return (tab: HTMLLIElement) => {
      const tabRect = tab.getBoundingClientRect();

      return side === "left"
        ? tabRect.left >= tabsListRect.left - tolerance
        : tabRect.right <= tabsListRect.right + tolerance;
    };
  }

  function handleScrollButtonClick(event: ButtonEvent) {
    const tabs = tabsList.querySelectorAll<HTMLLIElement>("[role='tab']");
    const step = getScrollDirection(event.currentTarget);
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

  function handleScrollButtonMouseDown(event: ButtonEvent) {
    if (event.buttons === 1) {
      keepScrollingTabsBy(5 * getScrollDirection(event.currentTarget));
    }
  }

  function handleTabClick(event: TabEvent) {
    const clickedID = event.currentTarget.dataset.tabid as string;

    if (selectedTab !== clickedID) {
      selectedTab = clickedID;
      onchange?.(clickedID);
    }
  }

  function handleTabFocusin(event: TabEvent) {
    activeTabStop = event.currentTarget.dataset.tabid;
    event.currentTarget.scrollIntoView(smoothScrollOptions);
  }

  function handleTabsFocusout(event: FocusEvent & { currentTarget: Element }) {
    if (isLeavingTabList(event)) {
      activeTabStop = getTabStop(items, selectedTab);
    }
  }

  function handleTabKeyDown(event: TabEvent<KeyboardEvent>) {
    handleTabListKeyDown(event, items, handleTabClick, (id) => {
      activeTabStop = id;
    });
  }

  function keepScrollingTabsBy(amount: number) {
    const { canScrollLeft, canScrollRight } = scrollStatus;

    tabsList.scrollBy(amount, 0);

    if ((canScrollLeft && amount < 0) || (canScrollRight && amount > 0)) {
      rafID = requestAnimationFrame(() => keepScrollingTabsBy(amount));
    }
  }

  function updateScrollStatus() {
    const { clientWidth, scrollLeft, scrollWidth } = tabsList;

    const canScroll = scrollWidth > clientWidth;
    const maxScroll = scrollWidth - clientWidth;

    scrollStatus = {
      canScroll,
      canScrollLeft: canScroll && scrollLeft > 0,
      canScrollRight: canScroll && scrollLeft < maxScroll,
    };
  }

  onMount(() => {
    tabsList.scrollTo(0, 0);

    return observeResize(tabsList, () => {
      const selectedIndex = items.findIndex((item) => item.id === selectedTab);

      tabsList.children[selectedIndex]?.scrollIntoView({
        behavior: "instant",
        block: "nearest",
        inline: "nearest",
      });

      updateScrollStatus();
    });
  });

  $effect.pre(() => {
    const isNewSelection = selectedTab !== previousSelectedTab;
    const currentItems = items;
    const tabExists = hasTab(currentItems, activeTabStop);

    previousSelectedTab = selectedTab;

    untrack(() => {
      const hasFocusWithin = tabsList?.contains(document.activeElement);

      // a focused tab stays focusable until it's removed
      if (!tabExists || (isNewSelection && !hasFocusWithin)) {
        activeTabStop = getTabStop(
          currentItems,
          (isNewSelection && selectedTab) || undefined,
        );
      }
    });
  });
</script>

{#snippet scrollButton(path: string, disabled: boolean)}
  <Button
    className={[
      "dusk-tab-scroll-button",
      !scrollStatus.canScroll && "dusk-tab-scroll-button--hidden",
    ]}
    {disabled}
    icon={{ path }}
    onclick={handleScrollButtonClick}
    onmousedown={handleScrollButtonMouseDown}
    onmouseup={() => cancelAnimationFrame(rafID)}
    tabindex={-1}
    variant="naked"
  />
{/snippet}

<div bind:this={rootElement} {...rest} class={["dusk-tabs", className]}>
  {@render scrollButton(mdiChevronLeft, !scrollStatus.canScrollLeft)}
  <ul
    bind:this={tabsList}
    class="dusk-tabs-list"
    onfocusout={handleTabsFocusout}
    onscroll={updateScrollStatus}
    role="tablist"
  >
    {#each items as { icon, id, label } (id)}
      <li
        aria-selected={id === selectedTab}
        class={[
          "dusk-tab-item",
          id === selectedTab && "dusk-tab-item--selected",
        ]}
        data-tabid={id}
        onclick={handleTabClick}
        onfocusin={handleTabFocusin}
        onkeydown={handleTabKeyDown}
        role="tab"
        tabindex={id === focusableTab ? 0 : -1}
      >
        <IconText
          {icon}
          text={icon ? label : (label ?? id)}
          textClass="dusk-tab-label"
        />
      </li>
    {/each}
  </ul>
  {@render scrollButton(mdiChevronRight, !scrollStatus.canScrollRight)}
</div>
