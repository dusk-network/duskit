import { mdiAccount, mdiHome } from "@mdi/js";
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { expect, it, vi } from "vitest";

import type { AnyComponent } from "../__shared__/types.js";

import { mount } from "./helpers.svelte.js";
import { createReactiveItems } from "./tabListState.svelte.js";

export const tabItems = [
  { id: "overview", label: "Overview" },
  { id: "details", label: "Details" },
  {
    icon: { path: mdiHome, position: "before" },
    id: "icon-before",
    label: "Icon before",
  },
  {
    icon: { path: mdiAccount, position: "after" },
    id: "icon-after",
    label: "Icon after",
  },
  { icon: { path: mdiHome }, id: "icon-only" },
  { id: "id-only" },
];

/**
 * The contract `Tabs` and `ContentSwitch` share as tab lists: selection,
 * roving `tabindex`, keyboard navigation and rendering of the tab items.
 */
export function itBehavesAsTabList(
  component: AnyComponent,
  selectedClass: string,
) {
  function mountTabList(props: Record<string, any> = {}) {
    const result = mount(component, {
      items: tabItems,
      selectedTab: "overview",
      ...props,
    });
    const tabs = result.queryAllByRole("tab");

    return {
      ...result,
      /** The indexes of the selected tab, of the tab stops and of the focus. */
      getState() {
        const selected = tabs.filter(
          (tab) => tab.getAttribute("aria-selected") === "true",
        );

        expect(
          Array.from(result.container.querySelectorAll(`.${selectedClass}`)),
        ).toEqual(selected);
        expect(selected.length).toBeLessThan(2);
        expect(
          tabs.every((tab) =>
            ["0", "-1"].includes(tab.getAttribute("tabindex")!),
          ),
        ).toBe(true);

        return [
          tabs.indexOf(selected[0]),
          tabs.flatMap((tab, idx) => (tab.tabIndex === 0 ? [idx] : [])),
          tabs.indexOf(document.activeElement as HTMLElement),
        ];
      },
      tabs,
    };
  }

  /** Runs the test with a focusable element outside of the tab list. */
  async function withOutsideButton(
    test: (button: HTMLElement) => Promise<void>,
  ) {
    const button = document.body.appendChild(document.createElement("button"));

    await test(button).finally(() => button.remove());
  }

  it("should render a tab list with the selected tab as its only tab stop", () => {
    const { getByRole, getState, tabs } = mountTabList();

    expect(getByRole("tablist")).toContainElement(tabs[0]);
    expect(tabs.map((tab) => tab.dataset.tabid)).toStrictEqual(
      tabItems.map((item) => item.id),
    );
    expect(getState()).toStrictEqual([0, [0], -1]);
  });

  it("should render an empty list without errors if `items` is an empty array", () => {
    const { getByRole, tabs } = mountTabList({ items: [] });

    expect(getByRole("tablist")).toBeInTheDocument();
    expect(tabs).toHaveLength(0);
  });

  it("should render the label, falling back to the id if there's no icon, and the icon in its position", () => {
    const { tabs } = mountTabList();

    expect(
      tabs.map((tab) => [
        tab.textContent?.trim(),
        ...Array.from(tab.children, (child) =>
          child.matches(".dusk-icon")
            ? child.querySelector("path")?.getAttribute("d")
            : child.nodeName,
        ),
      ]),
    ).toStrictEqual([
      ["Overview", "SPAN"],
      ["Details", "SPAN"],
      ["Icon before", mdiHome, "SPAN"],
      ["Icon after", "SPAN", mdiAccount],
      ["", mdiHome],
      ["id-only", "SPAN"],
    ]);
  });

  it.each([undefined, "non-existent-id"])(
    "should use the first tab as the tab stop if `selectedTab` is %o",
    async (selectedTab) => {
      const initial = mountTabList({ selectedTab });

      expect(initial.getState()).toStrictEqual([-1, [0], -1]);

      initial.unmount();

      const { getState, rerender } = mountTabList({ selectedTab: "details" });

      await rerender({ selectedTab });

      expect(getState()).toStrictEqual([-1, [0], -1]);
    },
  );

  it("should select a tab and call `onchange` when a tab that isn't selected is clicked or receives Enter or Space", async () => {
    const onchange = vi.fn();
    const { getState, tabs } = mountTabList({ onchange });

    // The selected tab and the other keys do nothing
    await fireEvent.click(tabs[0]);
    await fireEvent.keyDown(tabs[1], { key: "f" });

    expect(onchange).not.toHaveBeenCalled();

    await fireEvent.click(tabs[1]);

    // `false` means prevented: the page must not scroll
    expect(await fireEvent.keyDown(tabs[2], { key: "Enter" })).toBe(false);
    expect(await fireEvent.keyDown(tabs[3], { key: " " })).toBe(false);

    await fireEvent.keyDown(tabs[3], { key: "Enter" });

    expect(onchange.mock.calls).toStrictEqual([
      ["details"],
      ["icon-before"],
      ["icon-after"],
    ]);
    expect(getState()).toStrictEqual([3, [3], -1]);
  });

  it("should follow external selection changes, unless a tab owns the focus", async () => {
    const { getState, rerender, tabs } = mountTabList();

    await rerender({ selectedTab: "icon-before" });

    expect(getState()).toStrictEqual([2, [2], -1]);

    tabs[1].focus();
    await rerender({ selectedTab: "icon-after" });

    // The navigation goes on from the tab that owns the focus
    expect(getState()).toStrictEqual([3, [1], 1]);

    await fireEvent.keyDown(tabs[1], { key: "ArrowRight" });

    expect(getState()).toStrictEqual([3, [2], 2]);
  });

  it("should adopt the selection as the tab stop after the focus leaves", () =>
    withOutsideButton(async (outsideButton) => {
      const { getState, rerender, tabs } = mountTabList();

      tabs[0].focus();
      await fireEvent.keyDown(tabs[0], { key: "ArrowRight" });

      expect(getState()).toStrictEqual([0, [1], 1]);

      outsideButton.focus();

      await vi.waitFor(() => expect(getState()).toStrictEqual([0, [0], -1]));

      tabs[2].focus();
      await rerender({ selectedTab: "icon-after" });
      outsideButton.focus();

      await vi.waitFor(() => expect(getState()).toStrictEqual([3, [3], -1]));
    }));

  it("should keep a tab stop when the focusable tab is removed", async () => {
    const { getState, rerender, tabs } = mountTabList();

    await fireEvent.keyDown(tabs[0], { key: "End" });
    await rerender({ items: tabItems.slice(0, 2) });

    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(getState()[0]).toBe(0);
  });

  it("should keep a valid tab stop when a reactive items array is mutated in place", () => {
    const items = createReactiveItems([]);
    const { container } = render(component, { props: { items } });

    flushSync(() => {
      items.push({ id: "a", label: "A" }, { id: "b", label: "B" });
    });

    const afterPush = container.querySelectorAll<HTMLLIElement>('[role="tab"]');
    expect(afterPush[0]).toHaveAttribute("tabindex", "0");
    expect(afterPush[1]).toHaveAttribute("tabindex", "-1");

    flushSync(() => {
      items.shift();
    });

    const afterShift =
      container.querySelectorAll<HTMLLIElement>('[role="tab"]');
    expect(afterShift[0]).toHaveAttribute("tabindex", "0");

    // Pre-selected tab gets tabindex="0" when an empty reactive list is populated.
    const preselected = createReactiveItems([]);
    const second = render(component, {
      props: { items: preselected, selectedTab: "b" },
    });
    flushSync(() => {
      preselected.push({ id: "a", label: "A" }, { id: "b", label: "B" });
    });
    const preTabs =
      second.container.querySelectorAll<HTMLLIElement>('[role="tab"]');
    expect(preTabs[0]).toHaveAttribute("tabindex", "-1");
    expect(preTabs[1]).toHaveAttribute("tabindex", "0");
  });

  it("should navigate tab IDs containing selector-significant characters", async () => {
    const { getState, tabs } = mountTabList({
      items: [{ id: 'quote"id', label: "Quoted" }, { id: "plain" }],
      selectedTab: 'quote"id',
    });

    tabs[0].focus();
    await fireEvent.keyDown(tabs[0], { key: "ArrowRight" });

    expect(getState()).toStrictEqual([0, [1], 1]);
  });

  it("should move the focus and the tab stop with the arrow, Home and End keys, without changing the selection", async () => {
    const { getState, tabs } = mountTabList();
    const last = tabs.length - 1;

    tabs[0].focus();

    for (const [key, expected] of [
      ["ArrowRight", 1],
      ["ArrowRight", 2],
      ["ArrowLeft", 1],
      ["End", last],
      // Already there: nothing changes, the key is still handled
      ["End", last],
      ["ArrowRight", 0],
      ["ArrowLeft", last],
      ["Home", 0],
    ] as const) {
      // `false` means prevented: the page must not scroll
      expect(await fireEvent.keyDown(document.activeElement!, { key })).toBe(
        false,
      );
      expect(getState()).toStrictEqual([0, [expected], expected]);
    }
  });
}
