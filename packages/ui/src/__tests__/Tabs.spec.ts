import { cleanup, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { observeResize } from "../__shared__/observeResize.js";
import { Tabs } from "../index.js";
import { getAsHTMLElement } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";
import { itBehavesAsTabList, tabItems } from "./tabListContract.js";

vi.mock("../__shared__/observeResize.js", () => ({ observeResize: vi.fn() }));

describe("Tabs", () => {
  const CLIENT_WIDTH = 320;
  const rafSpy = vi.spyOn(window, "requestAnimationFrame");
  const cafSpy = vi.spyOn(window, "cancelAnimationFrame");
  const scrollBySpy = vi.spyOn(HTMLUListElement.prototype, "scrollBy");
  const scrollIntoViewSpy = vi.spyOn(HTMLLIElement.prototype, "scrollIntoView");
  const scrollToSpy = vi.spyOn(HTMLUListElement.prototype, "scrollTo");
  const scrollLeftSpy = vi
    .spyOn(HTMLUListElement.prototype, "scrollLeft", "get")
    .mockReturnValue(0);
  const scrollWidthSpy = vi
    .spyOn(HTMLUListElement.prototype, "scrollWidth", "get")
    .mockReturnValue(CLIENT_WIDTH * 2);

  vi.spyOn(HTMLUListElement.prototype, "clientWidth", "get").mockReturnValue(
    CLIENT_WIDTH,
  );

  const baseProps = { items: tabItems, selectedTab: "details" };
  const unobserve = vi.fn();
  let resizeCallback: Parameters<typeof observeResize>[1];

  vi.mocked(observeResize).mockImplementation((_, callback) => {
    resizeCallback = callback;

    return unobserve;
  });

  /** Mounts the tabs and notifies their first measurement. */
  async function mountTabs(props = {}) {
    const result = mount(Tabs, { ...baseProps, ...props });
    const [leftButton, rightButton] = Array.from(
      result.root.querySelectorAll<HTMLButtonElement>(
        ".dusk-tab-scroll-button",
      ),
    );

    resizeCallback({} as ResizeObserverEntry);
    await tick();

    return {
      ...result,
      /** Whether the scroll buttons are hidden, and each one disabled. */
      getScrollButtons: () => [
        leftButton.matches(".dusk-tab-scroll-button--hidden") &&
          rightButton.matches(".dusk-tab-scroll-button--hidden"),
        leftButton.disabled,
        rightButton.disabled,
      ],
      leftButton,
      rightButton,
      tabs: result.getAllByRole("tab"),
      tabsList: getAsHTMLElement(result.root, ".dusk-tabs-list"),
    };
  }

  afterEach(() => {
    // Unmounting must not be counted as a call of the next test
    cleanup();
    vi.clearAllMocks();
  });

  it('should render a "Tabs" component and reset its scroll status if no tab is selected', async () => {
    const { root } = await mountTabs({
      items: tabItems.slice(0, 3),
      selectedTab: undefined,
    });

    expect(root).toMatchSnapshot();
    expect(scrollToSpy).toHaveBeenCalledExactlyOnceWith(0, 0);
    expect(scrollIntoViewSpy).not.toHaveBeenCalled();
  });

  it("should scroll the selected tab into view if there's a selection, and a tab when it gains focus", async () => {
    const { tabs } = await mountTabs();

    expect(scrollIntoViewSpy).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ behavior: "instant" }),
    );
    expect(scrollIntoViewSpy.mock.contexts).toStrictEqual([tabs[1]]);

    await fireEvent.focusIn(tabs[0]);

    expect(scrollIntoViewSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ behavior: "smooth" }),
    );
    expect(scrollIntoViewSpy.mock.contexts).toStrictEqual([tabs[1], tabs[0]]);
  });

  it("should observe the tab list resize on mounting and stop observing when unmounting", async () => {
    const { tabsList, unmount } = await mountTabs();

    expect(observeResize).toHaveBeenCalledExactlyOnceWith(
      tabsList,
      expect.any(Function),
    );

    unmount();

    expect(unobserve).toHaveBeenCalledTimes(1);
  });

  itForwardsAttributes(Tabs, baseProps, "dusk-tabs");

  itBehavesAsTabList(Tabs, "dusk-tab-item--selected");

  it("should hide and disable the scroll buttons if there is enough horizontal space", async () => {
    scrollWidthSpy.mockReturnValueOnce(0);

    const { getScrollButtons } = await mountTabs();

    expect(getScrollButtons()).toStrictEqual([true, true, true]);
  });

  it("should show the scroll buttons when there isn't enough horizontal space and enable the appropriate ones", async () => {
    const { getScrollButtons, leftButton, rightButton, tabsList } =
      await mountTabs();

    expect(getScrollButtons()).toStrictEqual([false, true, false]);

    await fireEvent.mouseDown(rightButton, { buttons: 1 });

    expect(rafSpy).toHaveBeenCalledTimes(1);
    expect(scrollBySpy).toHaveBeenCalledExactlyOnceWith(5, 0);

    await fireEvent.mouseUp(rightButton);

    expect(cafSpy).toHaveBeenCalledTimes(1);

    scrollLeftSpy.mockReturnValueOnce(CLIENT_WIDTH);
    await fireEvent.scroll(tabsList);

    expect(getScrollButtons()).toStrictEqual([false, false, true]);

    vi.clearAllMocks();
    await fireEvent.mouseDown(leftButton, { buttons: 1 });

    expect(rafSpy).toHaveBeenCalledTimes(1);
    expect(scrollBySpy).toHaveBeenCalledExactlyOnceWith(-5, 0);

    await fireEvent.mouseUp(leftButton);
  });

  it("should keep scrolling while the scroll button is pressed, until the end is reached", async () => {
    const { rightButton, tabsList } = await mountTabs();
    const frames = 10;
    const waitFrames = async (amount: number) => {
      for (let i = 0; i < amount; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    };

    await fireEvent.mouseDown(rightButton, { buttons: 1 });
    await waitFrames(frames - 1);

    expect(scrollBySpy.mock.calls).toStrictEqual(Array(frames).fill([5, 0]));

    scrollLeftSpy.mockReturnValueOnce(CLIENT_WIDTH);
    await fireEvent.scroll(tabsList);
    scrollBySpy.mockClear();
    await waitFrames(3);

    // the frame that was already requested is the last one
    expect(scrollBySpy).toHaveBeenCalledTimes(1);
  });

  it("should ignore mouse down events if the primary button isn't the only one pressed", async () => {
    const { leftButton, rightButton } = await mountTabs();

    for (const button of [leftButton, rightButton]) {
      await fireEvent.mouseDown(button, { buttons: 2 });
      await fireEvent.mouseDown(button, { buttons: 3 });
    }

    expect(rafSpy).not.toHaveBeenCalled();
    expect(scrollBySpy).not.toHaveBeenCalled();
  });

  it("should bring the nearest tab into view on mouse clicks on scroll buttons", async () => {
    const { leftButton, rightButton, tabs, tabsList } = await mountTabs();
    const [firstTab, lastTab] = [tabs[0], tabs.at(-1)!];
    const mockRect = (element: HTMLElement, x: number) =>
      vi
        .spyOn(element, "getBoundingClientRect")
        .mockReturnValue(DOMRect.fromRect({ width: 100, x }));

    vi.spyOn(tabsList, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ width: CLIENT_WIDTH, x: 0 }),
    );
    tabs.forEach((tab) => mockRect(tab, 0));
    mockRect(firstTab, -100);
    mockRect(lastTab, CLIENT_WIDTH);
    scrollIntoViewSpy.mockClear();

    await fireEvent.click(rightButton);
    await fireEvent.click(leftButton);

    expect(scrollIntoViewSpy.mock.contexts).toStrictEqual([lastTab, firstTab]);
  });
});
