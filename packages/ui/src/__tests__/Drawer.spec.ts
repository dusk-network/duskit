import { cleanup } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Drawer } from "../index.js";
import { textSnippet } from "../test-helpers/index.js";

import {
  itForwardsAttributes,
  mount,
  reactiveSnippet,
} from "./helpers.svelte.js";

describe("Drawer", () => {
  const animationOptions = { duration: 400, easing: "ease-in-out" };
  const baseProps = { from: "left", open: false };
  const cancelAnimation = vi.fn();
  const getComputedStyleSpy = vi
    .spyOn(window, "getComputedStyle")
    .mockReturnValue({ transform: "none" } as CSSStyleDeclaration);
  const animateSpy = vi.spyOn(HTMLElement.prototype, "animate");
  let animations: PromiseWithResolvers<void>[] = [];

  async function finishAnimation(idx: number) {
    animations[idx].resolve();
    await animations[idx].promise;
  }

  const dispatchClick = () =>
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));

  function dispatchKeyDown(key: string) {
    const event = new KeyboardEvent("keydown", { cancelable: true, key });

    window.dispatchEvent(event);

    return event;
  }

  beforeEach(() => {
    // Each animation gets its own promise, to control the "finished"
    // state of multiple animations independently within a single test.
    animateSpy.mockImplementation(() => {
      const animation = Promise.withResolvers<void>();

      animations.push(animation);

      return {
        cancel() {
          cancelAnimation();
          // The native error thrown by the Web Animations API
          animation.reject(new DOMException("Aborted", "AbortError"));
        },
        finished: animation.promise,
      } as unknown as Animation;
    });
  });

  afterEach(async () => {
    cleanup();

    for (const animation of animations) {
      animation.resolve();
      await animation.promise.catch(() => {});
    }

    animations = [];
    vi.clearAllMocks();
  });

  it("should render the `Drawer` component in a closed state by default", () => {
    expect(mount(Drawer, baseProps).root).toMatchSnapshot();
  });

  itForwardsAttributes(
    Drawer,
    baseProps,
    "dusk-drawer",
    "dusk-drawer--from--left",
    "dusk-drawer--size--default",
  );

  it.each([
    ["left", "translateX(-100%)", "translateX(0)"],
    ["right", "translateX(100%)", "translateX(0)"],
    ["top", "translateY(-100%)", "translateY(0)"],
    ["bottom", "translateY(100%)", "translateY(0)"],
  ])(
    'should render a drawer from the "%s" position and animate it correctly',
    async (from, closed, opened) => {
      const { rerender, root } = mount(Drawer, { from, open: false });

      expect(root).toHaveClass(`dusk-drawer--from--${from}`);
      expect(animateSpy).not.toHaveBeenCalled();

      await rerender({ open: true });

      expect(animateSpy).toHaveBeenCalledExactlyOnceWith(
        [{ transform: closed }, { transform: opened }],
        animationOptions,
      );

      await finishAnimation(0);

      getComputedStyleSpy.mockReturnValueOnce({
        transform: opened,
      } as CSSStyleDeclaration);
      await rerender({ open: false });

      expect(animateSpy).toHaveBeenCalledTimes(2);
      expect(animateSpy).toHaveBeenLastCalledWith(
        [{ transform: opened }, { transform: closed }],
        animationOptions,
      );
    },
  );

  it.each(["small", "default", "large", "full"])(
    'should render a drawer with the "%s" size',
    (size) => {
      expect(mount(Drawer, { ...baseProps, size }).root).toHaveClass(
        `dusk-drawer--size--${size}`,
      );
    },
  );

  it("should correctly handle a full open and close animation cycle, its state and its callbacks", async () => {
    const callbacks = {
      onclose: vi.fn(),
      onclosing: vi.fn(),
      onopen: vi.fn(),
      onopening: vi.fn(),
    };
    const { rerender, root } = mount(Drawer, { ...baseProps, ...callbacks });
    /** The `aria-hidden` and `inert` attributes, and the state classes. */
    const expectState = (isOpen: boolean, areEventsEnabled: boolean) => {
      expect(root).toHaveAttribute("aria-hidden", `${!isOpen}`);
      expect(root).toHaveAttribute("inert", `${!isOpen}`);
      expect(root.classList.contains("dusk-drawer--open")).toBe(isOpen);
      expect(root.classList.contains("dusk-drawer--events-enabled")).toBe(
        areEventsEnabled,
      );
    };
    const expectCalls = (...expected: number[]) =>
      expect(
        [
          callbacks.onopening,
          callbacks.onopen,
          callbacks.onclosing,
          callbacks.onclose,
        ].map((callback) => callback.mock.calls.length),
      ).toStrictEqual(expected);

    expectState(false, false);

    await rerender({ open: true });

    expectState(true, false);
    expectCalls(1, 0, 0, 0);
    expect(animateSpy).toHaveBeenCalledTimes(1);

    await finishAnimation(0);
    await vi.waitFor(() => expectCalls(1, 1, 0, 0));

    expectState(true, true);

    await rerender({ open: false });

    expectState(false, false);
    expectCalls(1, 1, 1, 0);
    expect(animateSpy).toHaveBeenCalledTimes(2);

    await finishAnimation(1);
    await vi.waitFor(() => expectCalls(1, 1, 1, 1));
  });

  it("should handle rapid state changes, cancel the ongoing animation, and resume from the current computed style", async () => {
    const onclose = vi.fn();
    const onopen = vi.fn();
    const { rerender } = mount(Drawer, { ...baseProps, onclose, onopen });

    await rerender({ open: true });

    // The drawer is halfway through its opening animation
    getComputedStyleSpy.mockReturnValueOnce({
      transform: "translateX(-50%)",
    } as CSSStyleDeclaration);

    // Closing before the first animation ends cancels it
    await rerender({ open: false });

    expect(cancelAnimation).toHaveBeenCalledTimes(1);
    expect(animateSpy).toHaveBeenCalledTimes(2);
    expect(animateSpy).toHaveBeenLastCalledWith(
      [{ transform: "translateX(-50%)" }, { transform: "translateX(-100%)" }],
      animationOptions,
    );

    await finishAnimation(1);
    await vi.waitFor(() => expect(onclose).toHaveBeenCalledTimes(1));

    // The opening animation was aborted
    expect(onopen).not.toHaveBeenCalled();
  });

  it("should dispatch the `outsideclick` event only while the drawer is open", async () => {
    const onoutsideclick = vi.fn();
    const { rerender } = mount(Drawer, { ...baseProps, onoutsideclick });

    dispatchClick();

    expect(onoutsideclick).not.toHaveBeenCalled();

    await rerender({ open: true });
    dispatchClick();

    expect(onoutsideclick).toHaveBeenCalledTimes(1);

    await rerender({ open: false });
    dispatchClick();

    expect(onoutsideclick).toHaveBeenCalledTimes(1);
  });

  it("should call `oncancel` with the original event, preventing its default behavior, when the `Escape` key is pressed and the drawer is open", async () => {
    const oncancel = vi.fn();
    const { rerender } = mount(Drawer, { ...baseProps, oncancel, open: true });
    const event = dispatchKeyDown("Escape");

    expect(oncancel).toHaveBeenCalledTimes(1);
    expect(oncancel.mock.lastCall?.[0].originalEvent).toBe(event);
    expect(event.defaultPrevented).toBe(true);
    expect(dispatchKeyDown("Enter").defaultPrevented).toBe(false);

    await rerender({ open: false });

    expect(dispatchKeyDown("Escape").defaultPrevented).toBe(false);
    expect(oncancel).toHaveBeenCalledTimes(1);
  });

  it("should always keep its children in the DOM", async () => {
    const { rerender, root } = mount(Drawer, {
      ...baseProps,
      children: textSnippet("Content"),
    });

    expect(root).toHaveTextContent("Content");

    await rerender({ open: true });

    expect(root).toHaveTextContent("Content");
  });

  it("should tell its children whether to render their content, from the opening to the end of the closing", async () => {
    const { rerender, root } = mount(Drawer, {
      ...baseProps,
      children: reactiveSnippet((visible) => (visible ? "Visible" : "Hidden")),
    });

    expect(root).toHaveTextContent("Hidden");

    // Visible immediately, without waiting for the animation
    await rerender({ open: true });

    expect(root).toHaveTextContent("Visible");

    await finishAnimation(0);
    await rerender({ open: false });

    // Still visible during the closing animation
    expect(root).toHaveTextContent("Visible");

    await finishAnimation(1);
    await vi.waitFor(() => expect(root).toHaveTextContent("Hidden"));
  });
});
