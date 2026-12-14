import { readFileSync } from "node:fs";

import {
  computePosition,
  type ComputePositionReturn,
  arrow as setArrow,
  offset as setOffset,
} from "@floating-ui/dom";
import { cleanup, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Tooltip } from "../index.js";
import { IntersectionObserverMock } from "../test-helpers/index.js";

import { mount } from "./helpers.svelte.js";

vi.mock("@floating-ui/dom");
vi.useFakeTimers();

describe("Tooltip", () => {
  const baseProps = {
    defaultDelayHide: 300,
    defaultDelayShow: 500,
    defaultOffset: 12,
    defaultPlace: "bottom",
    id: "tooltip-id",
  };
  const defaultComputedPosition: ComputePositionReturn = {
    middlewareData: {},
    placement: "left",
    strategy: "fixed",
    x: 999,
    y: 888,
  };
  const invalidDataset = {
    tooltipDelayHide: "invalid delay",
    tooltipDelayShow: "invalid delay",
    tooltipId: baseProps.id,
    tooltipOffset: "invalid offset",
    tooltipPlace: "invalid placement",
  };
  const showEvents = ["focusIn", "mouseEnter"] as const;
  const hideEvents = ["focusOut", "mouseLeave"] as const;

  const clearTimeoutSpy = vi.spyOn(window, "clearTimeout");
  const ioDisconnectSpy = vi.spyOn(
    IntersectionObserver.prototype,
    "disconnect",
  );
  const ioObserveSpy = vi.spyOn(IntersectionObserver.prototype, "observe");
  const ioUnobserveSpy = vi.spyOn(IntersectionObserver.prototype, "unobserve");
  const moDisconnectSpy = vi.spyOn(MutationObserver.prototype, "disconnect");
  const moObserveSpy = vi.spyOn(MutationObserver.prototype, "observe");

  /** The element described by the tooltip before each test. */
  let previous: HTMLElement;
  let target: HTMLElement;
  let tooltip: HTMLElement;

  function addToBody<T extends Node>(node: T, dataset = {}) {
    if (node instanceof HTMLElement || node instanceof SVGElement) {
      Object.assign(node.dataset, dataset);
    }

    return document.body.appendChild(node);
  }

  const addTarget = (dataset: Record<string, string>, id: string) =>
    addToBody(Object.assign(document.createElement("div"), { id }), dataset);

  /** The tooltip visibility, its text and the id of the element it describes. */
  const getState = () => [
    tooltip.getAttribute("aria-hidden") === "false" ? "visible" : "hidden",
    tooltip.textContent,
    document.querySelector(`[aria-describedby="${baseProps.id}"]`)?.id ?? null,
  ];

  function mountTooltip(props = {}) {
    const result = mount(Tooltip, { ...baseProps, ...props });

    tooltip = result.root;

    return result;
  }

  /** Mounts the tooltip and shows it for the given element. */
  async function mountShown(element = target, props = {}) {
    mountTooltip(props);
    await fireEvent.focusIn(element);
    await vi.advanceTimersToNextTimerAsync();

    expect(getState()[0]).toBe("visible");

    vi.clearAllMocks();
  }

  vi.mocked(computePosition).mockResolvedValue(defaultComputedPosition);

  beforeEach(() => {
    previous = addTarget({}, "previous");
    previous.setAttribute("aria-describedby", baseProps.id);
    target = addTarget(
      { tooltipId: baseProps.id, tooltipText: "some text" },
      "target",
    );
  });

  afterEach(() => {
    // Unmounting must not be counted as a call of the next test
    cleanup();
    document.body.replaceChildren();
    vi.clearAllMocks();
  });

  afterAll(() => {
    vi.doUnmock("@floating-ui/dom");
    vi.restoreAllMocks();
  });

  it("should require the CSS release that provides the primitives it builds on", () => {
    const manifest = JSON.parse(readFileSync("package.json", "utf8"));

    expect(manifest.peerDependencies["@duskit/css"]).toBe("^3.0.0");
  });

  it("should render the Tooltip component", () => {
    const { getByRole } = mountTooltip();

    expect(getByRole("tooltip", { hidden: true })).toBe(tooltip);
    expect(tooltip).toMatchSnapshot();
  });

  it("should pass additional class names and attributes to the rendered element, but the `left` and `top` style rules", () => {
    mountTooltip({
      className: "foo bar",
      "data-baz": "baz",
      style: "color: red; left: 99px; top: 99px",
    });

    expect(tooltip).toHaveClass("dusk-tooltip", "foo", "bar");
    expect(tooltip).toHaveAttribute("data-baz", "baz");
    expect(tooltip.getAttribute("style")).toBe(
      "color: red; left: 0px; top: 0px;",
    );
  });

  it("should stop listening to the document body and disconnect its observers when unmounting", async () => {
    const { unmount } = mountTooltip();

    unmount();

    expect(ioDisconnectSpy).toHaveBeenCalledTimes(1);
    expect(moDisconnectSpy).toHaveBeenCalledTimes(1);

    for (const eventName of [...showEvents, ...hideEvents] as const) {
      await fireEvent[eventName](target);
    }

    await fireEvent.click(target);
    await fireEvent.keyDown(target, { key: "Escape" });

    expect(computePosition).not.toHaveBeenCalled();
    expect(clearTimeoutSpy).not.toHaveBeenCalled();
  });

  it("should cancel pending show timers and ignore late positioning after unmount", async () => {
    let resolvePosition!: (value: {
      middlewareData: Record<string, unknown>;
      placement: string;
      x: number;
      y: number;
    }) => void;
    vi.mocked(computePosition).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePosition = resolve as typeof resolvePosition;
        }) as ReturnType<typeof computePosition>,
    );

    const { unmount } = mountTooltip({ defaultDelayShow: 100 });

    await fireEvent.mouseEnter(target);
    unmount();

    resolvePosition({ middlewareData: {}, placement: "top", x: 10, y: 20 });
    await Promise.resolve();
    vi.runAllTimers();

    expect(target).not.toHaveAttribute("aria-describedby");
  });

  it("should clear its own aria-describedby on unmount during delayHide without touching unrelated descriptions", async () => {
    // Unmount during delayHide must clear the tooltip's aria-describedby.
    const first = mountTooltip({ defaultDelayHide: 200, defaultDelayShow: 0 });
    await fireEvent.mouseEnter(target);
    await vi.advanceTimersToNextTimerAsync();
    expect(target).toHaveAttribute("aria-describedby", baseProps.id);
    await fireEvent.mouseLeave(target);
    first.unmount();
    expect(target).not.toHaveAttribute("aria-describedby");

    // Unmount during delayShow must preserve an unrelated pre-existing aria-describedby.
    target.setAttribute("aria-describedby", "external-desc");
    const second = mountTooltip({ defaultDelayShow: 200 });
    await fireEvent.mouseEnter(target);
    second.unmount();
    expect(target).toHaveAttribute("aria-describedby", "external-desc");
  });

  it("should leave the tip's cross axis to Floating UI", () => {
    const styleElement = addToBody(document.createElement("style"));

    styleElement.textContent = readFileSync("src/tooltip/Tooltip.css", "utf8");

    const rules = Array.from(styleElement.sheet!.cssRules) as CSSStyleRule[];
    const sides = {
      bottom: ["left", "right"],
      left: ["top", "bottom"],
      right: ["top", "bottom"],
      top: ["left", "right"],
    };

    for (const [side, crossAxis] of Object.entries(sides)) {
      const { style } = rules.find(
        (rule) =>
          rule.selectorText ===
          `.dusk-tooltip[data-side="${side}"] .dusk-tooltip__tip`,
      )!;

      expect(style.getPropertyValue(side)).toBe("100%");

      for (const property of crossAxis) {
        expect(style.getPropertyValue(property)).toBe("");
        expect(style.getPropertyValue(`margin-${property}`)).toBe("");
      }
    }
  });

  describe("Tooltip show events", () => {
    it.each([
      ["is not a valid node", () => document.createTextNode("some text")],
      [
        "doesn't refer to the tooltip",
        () => addTarget({ tooltipId: "fake-tooltip-id" }, "other"),
      ],
      [
        'has the `data-tooltip-disabled` attribute set to "true"',
        () => {
          target.dataset.tooltipDisabled = "true";

          return target;
        },
      ],
    ])(
      "should ignore mouse enter and focus-in events if the target %s",
      async (_, getIgnoredTarget) => {
        const ignoredTarget = addToBody(getIgnoredTarget());

        mountTooltip();

        for (const eventName of showEvents) {
          await fireEvent[eventName](ignoredTarget);
          await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

          expect(getState()).toStrictEqual(["hidden", "", "previous"]);
        }

        expect(clearTimeoutSpy).not.toHaveBeenCalled();
        expect(computePosition).not.toHaveBeenCalled();
        expect(ioObserveSpy).not.toHaveBeenCalled();
      },
    );

    it.each(showEvents)(
      "should show the tooltip after its delay on a %s event if the target element refers to it, and start observing the target",
      async (eventName) => {
        mountTooltip();

        await fireEvent[eventName](target);

        expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
        expect(ioObserveSpy).toHaveBeenCalledExactlyOnceWith(target);
        expect(moObserveSpy).toHaveBeenCalledExactlyOnceWith(target, {
          attributeFilter: ["data-tooltip-disabled", "data-tooltip-text"],
          attributes: true,
        });
        expect(computePosition).toHaveBeenCalledExactlyOnceWith(
          target,
          tooltip,
          expect.objectContaining({ placement: "bottom", strategy: "fixed" }),
        );
        expect(setOffset).toHaveBeenCalledExactlyOnceWith({ mainAxis: 12 });
        expect(setArrow).toHaveBeenCalledExactlyOnceWith({
          element: tooltip.querySelector(".dusk-tooltip__tip"),
          padding: 8,
        });
        expect(getState()).toStrictEqual(["hidden", "some text", "previous"]);

        await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow - 1);

        expect(getState()).toStrictEqual(["hidden", "some text", "previous"]);

        await vi.advanceTimersByTimeAsync(1);

        expect(getState()).toStrictEqual(["visible", "some text", "target"]);
        expect(tooltip).toHaveClass("dusk-tooltip--place--left");
        expect(tooltip).toHaveAttribute("data-side", "left");
        expect(tooltip).toHaveStyle({ left: "999px", top: "888px" });
      },
    );

    it("should show the tooltip if the target is a SVG element", async () => {
      const svgTarget = addToBody(
        document.createElementNS("http://www.w3.org/2000/svg", "svg"),
        { tooltipId: baseProps.id, tooltipText: "SVG text" },
      );

      svgTarget.id = "svg";
      mountTooltip();

      await fireEvent.focusIn(svgTarget);
      await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

      expect(getState()).toStrictEqual(["visible", "SVG text", "svg"]);
    });

    it.each([
      [
        "the attributes defined on the target element, rather than the defaults",
        {
          tooltipDelayShow: "700",
          tooltipOffset: "0",
          tooltipPlace: "top-end",
        },
        {},
        { delay: 700, offset: 0, place: "top-end" },
      ],
      [
        "its defaults if the attributes on the target element are invalid",
        invalidDataset,
        { defaultDelayShow: 300 },
        { delay: 300, offset: 12, place: "bottom" },
      ],
      [
        "its internal defaults if both the attributes and its own defaults are invalid or missing",
        invalidDataset,
        {
          defaultDelayShow: undefined,
          defaultOffset: undefined,
          defaultPlace: undefined,
        },
        { delay: 500, offset: 10, place: "top" },
      ],
      [
        "no delay if the attribute on the target element is zero",
        { tooltipDelayShow: "0" },
        {},
        { delay: 0, offset: 12, place: "bottom" },
      ],
    ])("should use %s", async (_, dataset, props, expected) => {
      Object.assign(target.dataset, dataset);
      mountTooltip(props);

      await fireEvent.mouseEnter(target);

      expect(computePosition).toHaveBeenCalledExactlyOnceWith(
        target,
        tooltip,
        expect.objectContaining({ placement: expected.place }),
      );
      expect(setOffset).toHaveBeenCalledExactlyOnceWith({
        mainAxis: expected.offset,
      });

      if (expected.delay) {
        await vi.advanceTimersByTimeAsync(expected.delay - 1);

        expect(getState()[0]).toBe("hidden");

        await vi.advanceTimersByTimeAsync(1);
      }

      expect(getState()).toStrictEqual([
        "visible",
        target.dataset.tooltipText ?? "",
        "target",
      ]);
      expect(vi.getTimerCount()).toBe(0);
    });

    it.each(["error", "info", "success", "warning"])(
      "should ignore the removed data-tooltip-type=%s attribute",
      async (type) => {
        target.dataset.tooltipType = type;
        await mountShown();

        expect(tooltip.className).toBe(
          "dusk-tooltip dusk-tooltip--place--left",
        );
      },
    );

    it.each([
      [{ x: 23 }, "bottom-end", ["23px", ""]],
      [{ y: 42 }, "left-start", ["", "42px"]],
    ] as const)(
      "should position the tip for an aligned placement using the Floating UI arrow data %o",
      async (arrow, placement, expectedTipPosition) => {
        vi.mocked(computePosition).mockResolvedValueOnce({
          ...defaultComputedPosition,
          middlewareData: { arrow: { centerOffset: 0, ...arrow } },
          placement,
        });
        target.dataset.tooltipPlace = placement;
        await mountShown();

        const tip = tooltip.querySelector<HTMLElement>(".dusk-tooltip__tip")!;

        expect(tooltip).toHaveClass(`dusk-tooltip--place--${placement}`);
        expect(tooltip).toHaveAttribute("data-side", placement.split("-")[0]);
        expect([tip.style.left, tip.style.top]).toStrictEqual(
          expectedTipPosition,
        );
      },
    );

    it("should not show the tooltip after the delay if the target element doesn't exist anymore", async () => {
      mountTooltip();

      await fireEvent.mouseEnter(target);
      target.remove();
      await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

      expect(getState()).toStrictEqual(["hidden", "some text", "previous"]);
      expect(target).not.toHaveAttribute("aria-describedby");
    });

    it("should not show the tooltip if a hide event is triggered while the position is being computed", async () => {
      const { promise, resolve } =
        Promise.withResolvers<ComputePositionReturn>();

      vi.mocked(computePosition).mockReturnValueOnce(promise);
      mountTooltip({ defaultDelayHide: 0 });

      await fireEvent.mouseEnter(target);
      await fireEvent.mouseLeave(target);
      resolve(defaultComputedPosition);
      await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

      expect(getState()).toStrictEqual(["hidden", "", "previous"]);
      expect(ioUnobserveSpy).toHaveBeenCalledExactlyOnceWith(target);
      expect(moDisconnectSpy).toHaveBeenCalledTimes(1);
    });

    it("should not overwrite dynamically updated text if a show timer is pending (mobile race condition)", async () => {
      mountTooltip();

      await fireEvent.focusIn(target);
      target.dataset.tooltipText = "Dynamically updated text";
      await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

      expect(getState()).toStrictEqual([
        "visible",
        "Dynamically updated text",
        "target",
      ]);
    });

    it.each([
      ["the target", "pending", "hidden", () => target],
      [
        "a child of the target",
        "pending",
        "hidden",
        () => target.appendChild(document.createElement("span")),
      ],
      ["the target", "shown", "hidden", () => target],
      [
        "an unrelated element",
        "pending",
        "visible",
        () => addTarget({}, "unrelated"),
      ],
      [
        "an invalid node",
        "pending",
        "visible",
        () => addToBody(document.createTextNode("some text")),
      ],
    ])(
      "should handle a click on %s while the tooltip is %s, leaving it %s after the show delay",
      async (_, initialState, expectedVisibility, getClicked) => {
        const clicked = getClicked();

        // the tooltip listens in the capture phase
        target.addEventListener("click", (event) => event.stopPropagation());
        mountTooltip();

        await fireEvent.focusIn(target);

        if (initialState === "shown") {
          await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

          expect(getState()[0]).toBe("visible");
        }

        clearTimeoutSpy.mockClear();
        await fireEvent.click(clicked);

        // hiding on a click ignores the hide delay
        expect(getState()[0]).toBe("hidden");

        await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

        expect(getState()[0]).toBe(expectedVisibility);
        expect(clearTimeoutSpy).toHaveBeenCalledTimes(
          expectedVisibility === "hidden" ? 1 : 0,
        );
        expect(target.hasAttribute("aria-describedby")).toBe(
          expectedVisibility === "visible",
        );
      },
    );
  });

  describe("Tooltip hide events", () => {
    it.each([
      ["is not a valid node", () => document.createTextNode("some text")],
      [
        "doesn't refer to the tooltip",
        () => addTarget({ tooltipId: "fake-tooltip-id" }, "other"),
      ],
    ])(
      "should ignore mouse leave, focus-out and Escape key events if the target %s",
      async (_, getIgnoredTarget) => {
        const ignoredTarget = addToBody(getIgnoredTarget());

        await mountShown();

        for (const eventName of hideEvents) {
          await fireEvent[eventName](ignoredTarget);
        }

        await fireEvent.keyDown(ignoredTarget, { key: "Escape" });
        await vi.advanceTimersByTimeAsync(baseProps.defaultDelayHide);

        expect(getState()).toStrictEqual(["visible", "some text", "target"]);
        expect(clearTimeoutSpy).not.toHaveBeenCalled();
        expect(ioUnobserveSpy).not.toHaveBeenCalled();
        expect(moDisconnectSpy).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["its default delay on a focus-out event", {}, {}, "focusOut", 300],
      ["its default delay on a mouse leave event", {}, {}, "mouseLeave", 300],
      [
        "its default delay when the Escape key is pressed",
        {},
        {},
        "Escape",
        300,
      ],
      [
        "the delay defined on the target element, rather than the default",
        { tooltipDelayHide: "700" },
        {},
        "mouseLeave",
        700,
      ],
      [
        "its default delay if the one on the target element is invalid",
        invalidDataset,
        { defaultDelayHide: 100 },
        "focusOut",
        100,
      ],
      [
        "no delay if both the one on the target element and its default are invalid or missing",
        invalidDataset,
        { defaultDelayHide: undefined },
        "focusOut",
        0,
      ],
      [
        "no delay if the one on the target element is zero",
        { tooltipDelayHide: "0" },
        {},
        "mouseLeave",
        0,
      ],
    ] as const)(
      "should hide the tooltip after %s",
      async (_, dataset, props, trigger, expectedDelay) => {
        Object.assign(target.dataset, dataset);
        await mountShown(target, props);

        if (trigger === "Escape") {
          await fireEvent.keyDown(target, { key: "a" });

          expect(clearTimeoutSpy).not.toHaveBeenCalled();

          await fireEvent.keyDown(target, { key: "Escape" });
        } else {
          await fireEvent[trigger](target);
        }

        expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
        expect(ioUnobserveSpy).toHaveBeenCalledExactlyOnceWith(target);
        expect(moDisconnectSpy).toHaveBeenCalledTimes(1);

        if (expectedDelay) {
          await vi.advanceTimersByTimeAsync(expectedDelay - 1);

          expect(getState()).toStrictEqual(["visible", "some text", "target"]);

          await vi.advanceTimersByTimeAsync(1);
        }

        expect(getState()).toStrictEqual(["hidden", "", null]);
        expect(vi.getTimerCount()).toBe(0);
      },
    );

    it("should cancel a pending hide when the tooltip is shown again", async () => {
      await mountShown();

      await fireEvent.mouseLeave(target);
      await fireEvent.mouseEnter(target);
      await vi.advanceTimersByTimeAsync(baseProps.defaultDelayShow);

      expect(getState()).toStrictEqual(["visible", "some text", "target"]);
    });

    it.each([
      ["hide", "the target element is detached from the DOM", true, {}],
      ["keep", "unrelated elements are detached from the DOM", false, {}],
      [
        "hide",
        "the intersection ratio of the target element is less or equal to zero",
        false,
        { intersectionRatio: 0 },
      ],
      [
        "keep",
        "the intersection ratio of the target is greater than zero",
        false,
        { intersectionRatio: 1 },
      ],
    ])(
      "should %s the tooltip if %s",
      async (expected, _, detachTarget, entryData) => {
        const isHidden = expected === "hide";

        await mountShown();

        (detachTarget ? target : previous).remove();
        IntersectionObserverMock.trigger(target, entryData);
        await tick();

        expect(getState()[0]).toBe(isHidden ? "hidden" : "visible");
        expect(target.hasAttribute("aria-describedby")).toBe(!isHidden);
        expect(clearTimeoutSpy).toHaveBeenCalledTimes(+isHidden);
        expect(ioDisconnectSpy).toHaveBeenCalledTimes(+isHidden);
        expect(moDisconnectSpy).toHaveBeenCalledTimes(+isHidden);
      },
    );
  });

  describe("Tooltip dynamic attribute updates (mutation observer)", () => {
    it("should update the tooltip text when the dataset changes while visible", async () => {
      await mountShown();

      target.dataset.tooltipText = "Updated text";
      await tick();

      expect(getState()).toStrictEqual(["visible", "Updated text", "target"]);

      delete target.dataset.tooltipText;
      await tick();

      expect(getState()).toStrictEqual(["visible", "", "target"]);
      expect(moDisconnectSpy).not.toHaveBeenCalled();
    });

    it.each([
      [
        "`data-tooltip-disabled` becomes true while visible",
        () => {
          target.dataset.tooltipDisabled = "true";
        },
      ],
      [
        "the target is mutated after being detached from the DOM",
        () => {
          target.remove();
          target.dataset.tooltipText = "Ghost text";
        },
      ],
    ])(
      "should force hide the tooltip and disconnect both observers if %s",
      async (_, mutate) => {
        await mountShown();

        mutate();
        await tick();

        expect(getState()).toStrictEqual(["hidden", "", null]);
        expect(target).not.toHaveAttribute("aria-describedby");
        expect(ioDisconnectSpy).toHaveBeenCalledTimes(1);
        expect(moDisconnectSpy).toHaveBeenCalledTimes(1);
      },
    );
  });
});
