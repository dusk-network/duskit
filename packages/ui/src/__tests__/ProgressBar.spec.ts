import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { ProgressBar } from "../index.js";
import { getAsHTMLElement } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

/**
 * Vitest's fake timers simulate requestAnimationFrame at exactly 60fps
 * (every 16ms). To avoid floating point rounding issues and flakiness due
 * to intermediate frames, the animation tests use durations that are
 * multiples of 16, starting from the first one after the default 400ms.
 */
const MOTION_DURATION = 400;

describe("ProgressBar", () => {
  vi.useFakeTimers();

  afterEach(() => {
    vi.runAllTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  function mountProgressBar(props = {}) {
    const result = mount(ProgressBar, props);
    const bar = getAsHTMLElement(result.root, ".dusk-progress-bar__filler");

    return {
      ...result,
      bar,
      /** The ARIA value and the rounded width, after the motion's end. */
      async getProgress(duration = MOTION_DURATION) {
        await vi.advanceTimersByTimeAsync(duration);

        return [
          result.root.getAttribute("aria-valuenow"),
          bar.style.width && `${Math.round(parseFloat(bar.style.width))}%`,
        ];
      },
    };
  }

  it('should render the `ProgressBar` component with no current percentage set and using "default" as its size', () => {
    const { bar, root } = mountProgressBar();

    expect(root).toMatchSnapshot();
    expect(root).not.toHaveAttribute("aria-valuenow");
    expect(root).toHaveClass("dusk-progress-bar--size--default");
    expect(bar).toHaveClass("dusk-progress-bar__filler--undetermined");
    expect(bar.style.width).toBe("");
  });

  it('should allow to pick a direction for the progress bar using "ltr" as a default', async () => {
    const { rerender, root } = mountProgressBar();

    expect(root).toHaveAttribute("dir", "ltr");

    await rerender({ direction: "rtl" });

    expect(root).toHaveAttribute("dir", "rtl");

    await rerender({ direction: undefined });

    expect(root).toHaveAttribute("dir", "ltr");
  });

  it.each(["default", "small"])(
    'should allow to pick the "%s" size and add the correct CSS class for it',
    (size) => {
      expect(mountProgressBar({ size }).root).toHaveClass(
        `dusk-progress-bar--size--${size}`,
      );
    },
  );

  itForwardsAttributes(ProgressBar, {}, "dusk-progress-bar");

  it("should render and update the `ProgressBar` component when the current percentage property changes", async () => {
    const { bar, getProgress, rerender, root } = mountProgressBar({
      value: 33,
    });

    expect(await getProgress()).toStrictEqual(["33", "33%"]);
    expect(root).toHaveAttribute("aria-valuemax", "100");
    expect(root).toHaveAttribute("aria-valuemin", "0");
    expect(bar).not.toHaveClass("dusk-progress-bar__filler--undetermined");

    await rerender({ value: 50 });

    expect(await getProgress()).toStrictEqual(["50", "50%"]);
  });

  it("should clamp the percentage value between `0` and `100`", async () => {
    const { getProgress, rerender } = mountProgressBar({ value: 150 });

    expect(await getProgress()).toStrictEqual(["100", "100%"]);

    await rerender({ value: -50 });

    expect(await getProgress()).toStrictEqual(["0", "0%"]);
  });

  it("should restore the indeterminate state and clear the width when current percentage is set back to `undefined`", async () => {
    const { bar, getProgress, rerender, root } = mountProgressBar({
      value: 80,
    });

    expect(await getProgress()).toStrictEqual(["80", "80%"]);

    await rerender({ value: undefined });

    expect(await getProgress()).toStrictEqual([null, ""]);
    expect(root).not.toHaveAttribute("aria-valuemax");
    expect(root).not.toHaveAttribute("aria-valuemin");
    expect(bar).toHaveClass("dusk-progress-bar__filler--undetermined");
  });

  it("should allow for a custom easing function and react to its changes", async () => {
    const easing = vi.fn((t) => t);
    const newEasing = vi.fn((t) => t);
    const { getProgress, rerender } = mountProgressBar({ easing, value: 25 });

    expect(await getProgress()).toStrictEqual(["25", "25%"]);
    expect(easing).toHaveBeenCalled();

    easing.mockClear();

    await rerender({ easing: newEasing, value: 50 });

    expect(await getProgress()).toStrictEqual(["50", "50%"]);
    expect(easing).not.toHaveBeenCalled();
    expect(newEasing).toHaveBeenCalled();
  });

  it("should allow for a custom motion duration and react to its changes", async () => {
    const { getProgress, rerender } = mountProgressBar({
      easing: (t: number) => t,
      motionDuration: MOTION_DURATION / 2 + 8,
      value: 25,
    });

    expect(await getProgress(MOTION_DURATION / 2 + 8)).toStrictEqual([
      "25",
      "25%",
    ]);

    await rerender({ motionDuration: MOTION_DURATION * 2, value: 77 });

    expect(await getProgress()).toStrictEqual(["51", "51%"]);
    expect(await getProgress()).toStrictEqual(["77", "77%"]);
  });
});
