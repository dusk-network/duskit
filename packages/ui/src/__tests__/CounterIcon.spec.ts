import {
  mdiBell,
  mdiCircle,
  mdiNumeric1Circle,
  mdiNumeric9PlusCircle,
} from "@mdi/js";
import { describe, expect, it, vi } from "vitest";

import { CounterIcon } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("CounterIcon", () => {
  const baseProps = { baseIconPath: mdiBell, count: 0 };
  const getCounter = (root: HTMLElement) =>
    root.querySelector<SVGGElement>(".dusk-counter-icon__counter");

  it("should render the base icon without the counter when count is 0", () => {
    const { root } = mount(CounterIcon, baseProps);

    expect(root).toHaveClass(
      "dusk-icon",
      "dusk-counter-icon",
      "dusk-counter-icon--size--default",
    );
    expect(root.querySelector(`path[d="${mdiBell}"]`)).toBeInTheDocument();
    expect(getCounter(root)).toBeNull();
  });

  it.each([
    [1, mdiNumeric1Circle],
    [42, mdiNumeric9PlusCircle],
  ])(
    "should render the counter with its own icon for a count of %i",
    (count, path) => {
      const counter = getCounter(
        mount(CounterIcon, { ...baseProps, count }).root,
      );

      expect(
        counter?.querySelector(".dusk-counter-icon__foreground"),
      ).toHaveAttribute("d", mdiCircle);
      expect(
        counter?.querySelector(".dusk-counter-icon__background"),
      ).toHaveAttribute("d", path);
    },
  );

  it("should mount and unmount the counter group when the count toggles between 0 and a positive number", async () => {
    const { rerender, root } = mount(CounterIcon, baseProps);

    await rerender({ count: 1 });

    expect(getCounter(root)).toBeInTheDocument();

    await rerender({ count: 0 });

    expect(getCounter(root)).toBeNull();
  });

  itForwardsAttributes(CounterIcon, baseProps, "dusk-counter-icon");

  it("should apply the correct size class when the size prop is provided", () => {
    const { root } = mount(CounterIcon, { ...baseProps, size: "large" });

    expect(root).toHaveClass(
      "dusk-counter-icon--size--large",
      "dusk-icon--size--large",
    );
  });

  it("should trigger an animation modifying the transform style over time and settle back to the baseline", async () => {
    vi.useFakeTimers();

    const { rerender, root } = mount(CounterIcon, baseProps);

    // Trigger the animation by mounting the counter
    await rerender({ count: 1 });

    const counter = getCounter(root)!;

    // Allow the zero-duration reset (`progress.set(0)`) to flush to the DOM
    await vi.advanceTimersByTimeAsync(1);

    const initialStyle = counter.getAttribute("style");

    // Advance time by a generic small amount to catch the animation mid-flight
    await vi.advanceTimersByTimeAsync(100);

    const midFlightStyle = counter.getAttribute("style");

    expect(midFlightStyle).not.toBe(initialStyle);

    await vi.runAllTimersAsync();

    // The equilibrium state matches the baseline we started with
    expect(counter.getAttribute("style")).toBe(initialStyle);

    vi.useRealTimers();
  });
});
