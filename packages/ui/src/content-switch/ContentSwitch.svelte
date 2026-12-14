<script lang="ts">
  import { untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import IconText from "../__shared__/IconText.svelte";
  import {
    getTabStop,
    handleTabListKeyDown,
    hasTab,
    isLeavingTabList,
  } from "../__shared__/tabList.js";
  import type { ElementProps, TabItem } from "../__shared__/types.js";

  import "./ContentSwitch.css";

  type TabEvent<E extends Event = Event> = E & { currentTarget: HTMLLIElement };

  interface Props extends ElementProps<
    HTMLAttributes<HTMLUListElement>,
    "onchange" | "role"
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

  let rootElement: HTMLUListElement;

  export const getRootElement = () => rootElement;

  let expandedTab: string | undefined = $state();
  let activeTabStop: string | undefined = $state();
  let previousSelectedTab: string | undefined;
  const focusableTab = $derived(
    hasTab(items, activeTabStop)
      ? activeTabStop
      : getTabStop(items, selectedTab),
  );

  function handleTabsFocusout(event: FocusEvent & { currentTarget: Element }) {
    if (isLeavingTabList(event)) {
      expandedTab = selectedTab;
      activeTabStop = getTabStop(items, selectedTab);
    }
  }

  function handleTabClick(event: TabEvent) {
    const clickedID = event.currentTarget.dataset.tabid as string;

    if (selectedTab !== clickedID) {
      activeTabStop = clickedID;
      previousSelectedTab = clickedID;
      selectedTab = clickedID;
      onchange?.(clickedID);
    }
  }

  function handleTabFocus(event: TabEvent) {
    const { tabid } = event.currentTarget.dataset;

    expandedTab = tabid;
    activeTabStop = tabid;
  }

  function handleTabKeyDown(event: TabEvent<KeyboardEvent>) {
    handleTabListKeyDown(event, items, handleTabClick, (id) => {
      activeTabStop = id;
    });
  }

  function handleTabMouseOver(event: TabEvent) {
    expandedTab = event.currentTarget.dataset.tabid;
  }

  function collapseToSelection() {
    expandedTab = selectedTab;
  }

  $effect.pre(() => {
    const isNewSelection = selectedTab !== previousSelectedTab;
    const currentItems = items;
    const isFocusableTabGone = !hasTab(currentItems, activeTabStop);

    previousSelectedTab = selectedTab;

    untrack(() => {
      const hasFocusWithin = rootElement?.contains(document.activeElement);

      if (isNewSelection || isFocusableTabGone) {
        expandedTab = selectedTab;
      }

      // a focused tab stays focusable until it's removed
      if (isFocusableTabGone || (isNewSelection && !hasFocusWithin)) {
        activeTabStop = getTabStop(
          currentItems,
          (isNewSelection && selectedTab) || undefined,
        );
      }
    });
  });
</script>

<ul
  bind:this={rootElement}
  {...rest}
  class={["dusk-content-switch", className]}
  onfocusout={handleTabsFocusout}
  role="tablist"
>
  {#each items as { icon, id, label } (id)}
    <li
      aria-selected={id === selectedTab}
      class={[
        "dusk-content-switch__tab-item",
        id === expandedTab && "dusk-content-switch__tab-item--expanded",
        id === selectedTab && "dusk-content-switch__tab-item--selected",
      ]}
      data-tabid={id}
      onblur={collapseToSelection}
      onclick={handleTabClick}
      onfocus={handleTabFocus}
      onkeydown={handleTabKeyDown}
      onmouseover={handleTabMouseOver}
      onmouseout={collapseToSelection}
      role="tab"
      tabindex={id === focusableTab ? 0 : -1}
    >
      <IconText
        {icon}
        iconClass="dusk-content-switch__tab-icon"
        text={icon ? label : (label ?? id)}
        textClass="dusk-content-switch__tab-label"
      />
    </li>
  {/each}
</ul>
