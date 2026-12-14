import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import { ContentSwitch } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";
import { itBehavesAsTabList, tabItems } from "./tabListContract.js";

describe("ContentSwitch", () => {
  const baseProps = { items: tabItems, selectedTab: "overview" };

  function mountContentSwitch(props = {}) {
    const result = mount(ContentSwitch, { ...baseProps, ...props });
    const tabs = result.getAllByRole("tab");

    return {
      ...result,
      /** The indexes of the expanded tabs. */
      getExpanded: () =>
        tabs.flatMap((tab, idx) =>
          tab.matches(".dusk-content-switch__tab-item--expanded") ? [idx] : [],
        ),
      tabs,
    };
  }

  it("should render the `ContentSwitch` component", () => {
    expect(
      mount(ContentSwitch, { ...baseProps, items: tabItems.slice(0, 3) }).root,
    ).toMatchSnapshot();
  });

  itForwardsAttributes(ContentSwitch, baseProps, "dusk-content-switch");

  itBehavesAsTabList(ContentSwitch, "dusk-content-switch__tab-item--selected");

  it.each([
    ["mouseover", "mouseout", fireEvent.mouseOver, fireEvent.mouseOut],
    ["focus", "blur", fireEvent.focus, fireEvent.blur],
  ])(
    "should expand a tab on `%s` and go back to the selected one on `%s`",
    async (_, __, enter, leave) => {
      const { getExpanded, tabs } = mountContentSwitch();

      // The selected tab is the one expanded by default
      expect(getExpanded()).toStrictEqual([0]);

      await enter(tabs[1]);

      expect(getExpanded()).toStrictEqual([1]);

      await leave(tabs[1]);

      expect(getExpanded()).toStrictEqual([0]);
    },
  );

  it("should expand the selected tab when the selection changes, and none if there's no selection", async () => {
    const { getExpanded, rerender, tabs } = mountContentSwitch();

    await fireEvent.mouseOver(tabs[2]);
    await rerender({ selectedTab: "details" });

    expect(getExpanded()).toStrictEqual([1]);

    await fireEvent.click(tabs[3]);
    await fireEvent.mouseOut(tabs[3]);

    expect(getExpanded()).toStrictEqual([3]);

    await rerender({ selectedTab: "non-existent-id" });

    expect(getExpanded()).toStrictEqual([]);
  });

  it("should collapse to the selected tab when the focus leaves the list", async () => {
    const { getExpanded, tabs } = mountContentSwitch();

    tabs[0].focus();
    await fireEvent.keyDown(tabs[0], { key: "ArrowRight" });

    expect(getExpanded()).toStrictEqual([1]);

    await fireEvent.focusOut(tabs[1], { relatedTarget: document.body });

    expect(getExpanded()).toStrictEqual([0]);
  });
});
