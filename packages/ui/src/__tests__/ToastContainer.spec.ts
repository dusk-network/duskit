import { cleanup, fireEvent } from "@testing-library/svelte";
import { get, writable } from "svelte/store";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_ANIM_DURATION } from "../__shared__/constants.js";
import {
  createNotificationStore,
  NOTIFICATION_CONTEXT_KEY,
  type NotificationItem,
  ToastContainer,
} from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

function changeVisibilityStateTo(value: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

function dispatchPointerEvent(
  target: Element | Window,
  type: string,
  pointerType: string,
) {
  const event = new Event(type, { bubbles: true });

  Object.defineProperties(event, {
    pointerId: { value: 7 },
    pointerType: { value: pointerType },
  });
  target.dispatchEvent(event);
}

describe("ToastContainer", () => {
  const DEFAULT_TIMEOUT = 5000;
  const MIN_TIMEOUT = 3000;
  const MAX_TIMEOUT = 4000;
  const originalVisibilityState = Object.getOwnPropertyDescriptor(
    Document.prototype,
    "visibilityState",
  )!;
  const baseItem = { date: new Date(), iconPath: "M1 1h22v22H1z" };
  const baseData: NotificationItem[] = [
    {
      ...baseItem,
      dismissable: true,
      id: "id-1",
      mode: "toast",
      timeout: MAX_TIMEOUT,
      title: "Slow",
      type: "info",
    },
    {
      ...baseItem,
      dismissable: true,
      id: "id-2",
      mode: "panel",
      read: false,
      title: "Panel",
      type: "warning",
    },
    {
      ...baseItem,
      dismissable: false,
      id: "id-3",
      mode: "toast",
      timeout: MIN_TIMEOUT,
      title: "Fast",
      type: "error",
    },
  ];
  const lateToast = {
    dismissable: false,
    mode: "toast",
    timeout: 100,
    title: "Late",
    type: "info",
  } as const;

  vi.useFakeTimers();

  // these needs to be declared after `vi.useFakeTimers()`
  const cafSpy = vi.spyOn(window, "cancelAnimationFrame");
  const rafSpy = vi.spyOn(window, "requestAnimationFrame");

  function mountContainer(data = baseData, props = {}) {
    const store = createNotificationStore(writable(data));
    const removeSpy = vi.spyOn(store, "remove");
    const result = mount(ToastContainer, { store, ...props });
    const getTitles = () =>
      Array.from(
        result.root.querySelectorAll("header > strong"),
        (title) => title.textContent,
      );

    return { ...result, getTitles, removeSpy, store };
  }

  afterEach(async () => {
    await vi.runOnlyPendingTimersAsync();

    // Unmounting must not be counted as a call of the next test
    cleanup();
    vi.clearAllMocks();
  });

  afterAll(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    Object.defineProperty(
      Document.prototype,
      "visibilityState",
      originalVisibilityState,
    );
  });

  it('should render only the notifications with the "toast" mode, running its loop until it\'s unmounted', () => {
    const { getTitles, root, unmount } = mountContainer();

    expect(getTitles()).toStrictEqual(["Slow", "Fast"]);
    expect(getComputedStyle(root).pointerEvents).toBe("auto");
    expect(rafSpy).toHaveBeenCalled();
    expect(cafSpy).not.toHaveBeenCalled();

    unmount();

    expect(cafSpy).toHaveBeenCalledTimes(1);
  });

  it("should render an empty container without starting the loop if there are no toasts, even when the tab becomes visible again", () => {
    const { root } = mountContainer([baseData[1]]);

    changeVisibilityStateTo("hidden");
    changeVisibilityStateTo("visible");

    expect(root.childElementCount).toBe(0);
    expect(rafSpy).not.toHaveBeenCalled();
  });

  it("should use the store from the context if the `store` prop is not provided, and throw without both", () => {
    const store = createNotificationStore(writable(baseData));
    const { root } = mount(
      ToastContainer,
      {},
      new Map([[NOTIFICATION_CONTEXT_KEY, store]]),
    );

    expect(root.childElementCount).toBe(2);
    expect(() => mount(ToastContainer, {})).toThrow(
      "`getNotificationContext` must be used within a `NotificationProvider`",
    );
  });

  it("should accept a tooltip id that will be passed down to the toasts", async () => {
    const { getByLabelText, rerender } = mountContainer();

    expect(getByLabelText("Dismiss")).not.toHaveAttribute("data-tooltip-id");

    await rerender({ tooltipId: "my-tooltip" });

    expect(getByLabelText("Dismiss")).toHaveAttribute(
      "data-tooltip-id",
      "my-tooltip",
    );
  });

  itForwardsAttributes(
    ToastContainer,
    { store: createNotificationStore(writable([])) },
    "dusk-toast-container",
    "dusk-toast-container--placement--top-right",
  );

  it.each(["bottom-left", "bottom-right", "top-left", "top-right"] as const)(
    "should support the %s placement, without mirroring it in RTL",
    async (placement) => {
      const { rerender, root } = mountContainer();

      await rerender({ placement });

      expect(root).toHaveClass(`dusk-toast-container--placement--${placement}`);

      root.dir = "rtl";

      const styles = getComputedStyle(root);
      const [side, oppositeSide] = placement.endsWith("left")
        ? ["left", "right"]
        : ["right", "left"];

      expect(styles.getPropertyValue(side)).not.toBe("");
      expect(["", "auto"]).toContain(styles.getPropertyValue(oppositeSide));

      await rerender({ placement: undefined });

      expect(root).toHaveClass("dusk-toast-container--placement--top-right");
    },
  );

  it.each([
    ["top-left", "-100%"],
    ["bottom-right", "100%"],
  ])(
    "should slide the toasts from the side of the %s placement",
    async (placement, expectedOffset) => {
      const animateSpy = vi.spyOn(Element.prototype, "animate");
      const { store } = mountContainer([], { placement });

      store.add(lateToast);
      await vi.advanceTimersByTimeAsync(0);

      expect(animateSpy.mock.calls[0][0]).toContainEqual({
        opacity: "0",
        transform: `translate(${expectedOffset}, 0px)`,
      });
    },
  );

  it("should remove the toasts when their timers expire, showing their decay progress", async () => {
    const { getTitles, removeSpy, root } = mountContainer();
    const getProgresses = () =>
      Array.from(root.querySelectorAll("[role='progressbar']"), (bar) =>
        Number(bar.getAttribute("aria-valuenow")),
      );

    expect(getProgresses()).toStrictEqual([0, 0]);

    await vi.advanceTimersByTimeAsync(MIN_TIMEOUT / 2);

    const [slowProgress, fastProgress] = getProgresses();

    expect(slowProgress).toBeGreaterThan(30);
    expect(fastProgress).toBeGreaterThan(slowProgress);
    expect(fastProgress).toBeLessThanOrEqual(50);
    expect(removeSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(MIN_TIMEOUT / 2 + DEFAULT_ANIM_DURATION);

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("id-3");
    expect(getTitles()).toStrictEqual(["Slow"]);

    await vi.advanceTimersByTimeAsync(MAX_TIMEOUT - MIN_TIMEOUT);

    expect(removeSpy).toHaveBeenLastCalledWith("id-1");
    expect(root.childElementCount).toBe(0);
  });

  it("should apply a default timeout when a toast does not specify one", async () => {
    const { timeout, ...toastWithoutTimeout } = baseData[2] as Extract<
      NotificationItem,
      { mode: "toast" }
    >;
    const { removeSpy } = mountContainer([toastWithoutTimeout]);

    await vi.advanceTimersByTimeAsync(DEFAULT_TIMEOUT - 100);

    expect(removeSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(100 + DEFAULT_ANIM_DURATION);

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("id-3");
  });

  it("should skip the toasts that are already expired, but still in the store", async () => {
    const { removeSpy } = mountContainer();

    // the expired toast stays in the store
    removeSpy.mockImplementationOnce(() => {});

    await vi.advanceTimersByTimeAsync(MIN_TIMEOUT + 32);

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("id-3");
  });

  it("should stop scheduling new frames when the last toast leaves the store", async () => {
    const { store } = mountContainer();
    const loop = rafSpy.mock.lastCall![0];

    store.clear();
    await vi.advanceTimersByTimeAsync(16);
    rafSpy.mockClear();

    // a frame that was already queued by the browser
    loop(performance.now());

    expect(rafSpy).not.toHaveBeenCalled();
  });

  it("should remove a toast when it's dismissed, dropping its timer, and time the toasts added later", async () => {
    const { getByLabelText, getTitles, removeSpy, root, store } =
      mountContainer();

    await fireEvent.click(getByLabelText("Dismiss"));
    await vi.advanceTimersByTimeAsync(DEFAULT_ANIM_DURATION);

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("id-1");
    expect(getTitles()).toStrictEqual(["Fast"]);

    await vi.advanceTimersByTimeAsync(MAX_TIMEOUT);

    // the dismissed toast's timer went with it, so its timeout removes nothing
    expect(removeSpy.mock.calls).toStrictEqual([["id-1"], ["id-3"]]);
    expect(root.childElementCount).toBe(0);

    const { id } = store.add(lateToast);

    await vi.advanceTimersByTimeAsync(0);

    expect(getTitles()).toStrictEqual(["Late"]);
    expect(removeSpy).toHaveBeenCalledTimes(2);

    await vi.advanceTimersByTimeAsync(100 + DEFAULT_ANIM_DURATION);

    expect(removeSpy).toHaveBeenLastCalledWith(id);
    expect(root.childElementCount).toBe(0);
  });

  it.each([
    [
      "the mouse is inside the container",
      "pointerenter",
      "mouse",
      "pointerleave",
    ],
    ["a touch is cancelled", "pointerdown", "touch", "pointercancel"],
    ["a touch is released", "pointerdown", "touch", "pointerup"],
  ])(
    "should pause every decay timer, including the ones of incoming toasts, until %s",
    async (_, pauseEvent, pointerType, resumeEvent) => {
      const { getTitles, removeSpy, root, store } = mountContainer();

      dispatchPointerEvent(root, pauseEvent, pointerType);
      store.add(lateToast);
      await vi.advanceTimersByTimeAsync(MAX_TIMEOUT * 10);

      expect(removeSpy).not.toHaveBeenCalled();
      expect(getTitles()).toStrictEqual(["Late", "Slow", "Fast"]);

      dispatchPointerEvent(
        resumeEvent === "pointerleave" ? root : window,
        resumeEvent,
        pointerType,
      );
      await vi.advanceTimersByTimeAsync(MAX_TIMEOUT + DEFAULT_ANIM_DURATION);

      expect(removeSpy).toHaveBeenCalledTimes(3);
      expect(root.childElementCount).toBe(0);
    },
  );

  it.each([
    ["pointerenter", "touch"],
    ["pointerdown", "mouse"],
    ["pointerdown", "pen"],
  ])(
    "should not pause the decay timers on a %s event of a %s pointer",
    async (type, pointerType) => {
      const { removeSpy, root } = mountContainer();

      dispatchPointerEvent(root, type, pointerType);
      dispatchPointerEvent(window, "pointerup", pointerType);
      await vi.advanceTimersByTimeAsync(MAX_TIMEOUT + DEFAULT_ANIM_DURATION);

      expect(removeSpy).toHaveBeenCalledTimes(2);
    },
  );

  it("should suspend the decay loop when the tab is hidden and realign the clocks upon return", async () => {
    const { getTitles, removeSpy, store } = mountContainer();

    await vi.advanceTimersByTimeAsync(1000);
    changeVisibilityStateTo("hidden");

    expect(cafSpy).toHaveBeenCalledTimes(1);

    store.add({ ...lateToast, timeout: MAX_TIMEOUT });
    await vi.advanceTimersByTimeAsync(36_000_000);

    expect(removeSpy).not.toHaveBeenCalled();
    expect(get(store.toasts)).toHaveLength(3);

    changeVisibilityStateTo("visible");
    await vi.advanceTimersByTimeAsync(
      MIN_TIMEOUT - 1000 + DEFAULT_ANIM_DURATION,
    );

    expect(removeSpy).toHaveBeenCalledExactlyOnceWith("id-3");
    expect(getTitles()).toStrictEqual(["Late", "Slow"]);
  });
});
