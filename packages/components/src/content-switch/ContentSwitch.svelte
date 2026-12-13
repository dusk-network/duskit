<svelte:options immutable={true} />

<script>
  /** @typedef {import("./ContentSwitch").ContentSwitchProps} ContentSwitchProps */

  import { createEventDispatcher } from "svelte";
  import { makeClassName } from "@duskit/string";

  import { Icon } from "../..";
  import {
    getTabStop,
    handleTabListKeyDown,
    hasTab,
    isLeavingTabList,
  } from "../__shared__/tabList";

  import "./ContentSwitch.css";

  /** @type {ContentSwitchProps["className"]} */
  export let className = undefined;

  /** @type {ContentSwitchProps["items"]} */
  export let items;

  /** @type {ContentSwitchProps["selectedTab"]} */
  export let selectedTab = undefined;

  /** @type {HTMLUListElement} */
  let rootElement;

  export const getRootElement = () => rootElement;

  /** @type {string | undefined} */
  let expandedTab;

  /** @type {string | undefined} */
  let focusableTab;

  /** @type {string | undefined} */
  let internalSelectedTab;

  const dispatch = createEventDispatcher();

  function handleTabBlur() {
    expandedTab = internalSelectedTab;
  }

  /** @type {import("svelte/elements").FocusEventHandler<HTMLUListElement>} */
  function handleTabsFocusout(event) {
    if (isLeavingTabList(event)) {
      expandedTab = internalSelectedTab;
      focusableTab = getTabStop(items, selectedTab);
    }
  }

  /** @type {import("svelte/elements").EventHandler<Event, HTMLLIElement>} */
  function handleTabClick(event) {
    const clickedID = event.currentTarget.dataset.tabid;

    if (selectedTab !== clickedID) {
      focusableTab = clickedID;
      internalSelectedTab = clickedID;
      selectedTab = clickedID;
      dispatch("change", clickedID);
    }
  }

  /** @type {import("svelte/elements").EventHandler<Event, HTMLLIElement>} */
  function handleTabFocus(event) {
    const { tabid } = event.currentTarget.dataset;

    expandedTab = tabid;
    focusableTab = tabid;
  }

  /** @type {import("svelte/elements").KeyboardEventHandler<HTMLLIElement>} */
  function handleTabKeyDown(event) {
    handleTabListKeyDown(event, items, handleTabClick, (id) => {
      focusableTab = id;
    });
  }

  /** @type {import("svelte/elements").EventHandler<Event, HTMLLIElement>} */
  function handleTabMouseOut() {
    expandedTab = internalSelectedTab;
  }

  /** @type {import("svelte/elements").EventHandler<Event, HTMLLIElement>} */
  function handleTabMouseOver(event) {
    expandedTab = event.currentTarget.dataset.tabid;
  }

  $: {
    const isNewSelection = selectedTab !== internalSelectedTab;
    const hasFocusWithin = rootElement?.contains(document.activeElement);

    internalSelectedTab = selectedTab;

    if (isNewSelection || !hasTab(items, focusableTab)) {
      expandedTab = selectedTab;
    }

    // a focused tab stays focusable until it's removed
    if (!hasTab(items, focusableTab) || (isNewSelection && !hasFocusWithin)) {
      focusableTab = getTabStop(
        items,
        (isNewSelection && selectedTab) || undefined,
      );
    }
  }
  $: classes = makeClassName(["dusk-content-switch", className]);
</script>

<ul
  bind:this={rootElement}
  {...$$restProps}
  class={classes}
  on:focusout={handleTabsFocusout}
  role="tablist"
>
  {#each items as item (item.id)}
    {@const { icon, id, label } = item}
    <li
      aria-selected={id === selectedTab}
      class="dusk-content-switch__tab-item"
      class:dusk-content-switch__tab-item--expanded={id === expandedTab}
      class:dusk-content-switch__tab-item--selected={id === selectedTab}
      data-tabid={id}
      on:blur={handleTabBlur}
      on:click={handleTabClick}
      on:focus={handleTabFocus}
      on:keydown={handleTabKeyDown}
      on:mouseover={handleTabMouseOver}
      on:mouseout={handleTabMouseOut}
      role="tab"
      tabindex={id === focusableTab ? 0 : -1}
    >
      {#if icon?.position === "after"}
        {#if label}
          <span class="dusk-content-switch__tab-label">{label}</span>
        {/if}
        <Icon className="dusk-content-switch__tab-icon" path={icon.path} />
      {:else if icon}
        <Icon className="dusk-content-switch__tab-icon" path={icon.path} />
        {#if label}
          <span class="dusk-content-switch__tab-label">{label}</span>
        {/if}
      {:else}
        <span class="dusk-content-switch__tab-label">{label ?? id}</span>
      {/if}
    </li>
  {/each}
</ul>
