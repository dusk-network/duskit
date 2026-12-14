import { render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { Rerender } from "../index.js";

import { reactiveSnippet } from "./helpers.svelte.js";

describe("Rerender", () => {
  vi.useFakeTimers();

  let domMutations = 0;

  const mutationObserver = new MutationObserver(() => domMutations++);

  function renderAndObserve(props: Record<string, any> = {}) {
    const result = render(Rerender, { props, target: document.body });

    mutationObserver.observe(result.container, {
      childList: true,
      subtree: true,
    });

    return result;
  }

  /** Children showing how many times they have been rendered before. */
  function renderCounter(props = {}) {
    let counter = 0;

    return renderAndObserve({
      ...props,
      children: createRawSnippet(() => ({
        render: () => `<span>${counter++}</span>`,
      })),
    });
  }

  /** Generates the given values, one for each call. */
  const generatorOf = (values: unknown[]) => {
    let index = 0;

    return () => values[index++];
  };

  afterEach(() => {
    mutationObserver.disconnect();
    domMutations = 0;
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render its content and re-render it every second by default", async () => {
    const { container } = renderCounter();

    expect(container.textContent).toBe("0");

    await vi.advanceTimersByTimeAsync(1000);

    expect(container.textContent).toBe("1");

    await vi.advanceTimersByTimeAsync(1000);

    expect(container.textContent).toBe("2");
    expect(domMutations).toBe(2);
  });

  it("should accept a custom interval for re-renders", async () => {
    const { container } = renderCounter({ interval: 2000 });

    for (const expected of ["0", "1", "1", "2"]) {
      await vi.advanceTimersByTimeAsync(1000);

      expect(container.textContent).toBe(expected);
    }

    expect(domMutations).toBe(2);
  });

  it("should accept a function for the `interval` property and dynamically evaluate it to schedule the next update", async () => {
    const delays = [1000, 2000, 3000];
    const interval = vi.fn(generatorOf(delays));
    const { container } = renderCounter({ interval });

    for (const [idx, delay] of delays.entries()) {
      expect(interval).toHaveBeenCalledTimes(idx + 1);

      // 1ms before the tick
      await vi.advanceTimersByTimeAsync(delay - 1);

      expect(container.textContent).toBe(`${idx}`);

      await vi.advanceTimersByTimeAsync(1);

      expect(container.textContent).toBe(`${idx + 1}`);
    }

    expect(interval).toHaveBeenCalledTimes(4);
    expect(domMutations).toBe(3);
  });

  it.each([
    ["value", 1000, 2000],
    ["function reference", vi.fn(() => 1000), vi.fn(() => 2000)],
  ])(
    "should clear the previous timeout and schedule a new one when the `interval` %s changes",
    async (_, interval, newInterval) => {
      const { container, rerender } = renderCounter({ interval });

      // Halfway through the first interval
      await vi.advanceTimersByTimeAsync(500);
      await rerender({ interval: newInterval });

      if (typeof interval === "function") {
        expect(interval).toHaveBeenCalledTimes(1);
        expect(newInterval).toHaveBeenCalledTimes(1);
      }

      // If the old 1000ms timer wasn't cleared, it would fire now
      await vi.advanceTimersByTimeAsync(500);

      expect(container.textContent).toBe("0");
      expect(domMutations).toBe(0);

      // Completes the new 2000ms timer
      await vi.advanceTimersByTimeAsync(1500);

      expect(container.textContent).toBe("1");
      expect(domMutations).toBe(1);
    },
  );

  it("should synchronously update the rendered value when the `generateValue` prop changes", async () => {
    const { container, rerender } = renderAndObserve({
      generateValue: () => "first",
    });

    expect(container.textContent).toBe("first");

    // A new function reference generating the same value
    await rerender({ generateValue: () => "first" });

    expect(container.textContent).toBe("first");
    expect(domMutations).toBe(0);

    await rerender({ generateValue: () => "second" });

    expect(container.textContent).toBe("second");
    expect(domMutations).toBe(1);
  });

  it("should use the generated value as content, re-rendering only if it differs from the previous one by the `SameValueZero` comparison", async () => {
    const { container } = renderAndObserve({
      generateValue: generatorOf([1, 2, 0, -0, NaN, NaN, 3, 3, 4]),
    });
    const expected = [
      ["2", 1],
      ["0", 2],
      ["0", 2],
      ["NaN", 3],
      ["NaN", 3],
      ["3", 4],
      ["3", 4],
      ["4", 5],
    ];

    expect(container.textContent).toBe("1");

    for (const [text, mutations] of expected) {
      await vi.advanceTimersByTimeAsync(1000);

      expect([container.textContent, domMutations]).toStrictEqual([
        text,
        mutations,
      ]);
    }
  });

  it("should expose the custom generated value and let it be used as part of custom content", async () => {
    const { container } = renderAndObserve({
      children: reactiveSnippet((value) => `now the value is: ${value}`),
      generateValue: generatorOf([0, 1, 2]),
    });

    for (const value of [0, 1, 2]) {
      expect(container.querySelector("span")?.textContent).toBe(
        `now the value is: ${value}`,
      );

      await vi.advanceTimersByTimeAsync(1000);
    }
  });

  it("should clear the timeout when the component is unmounted", () => {
    const clearTimeoutSpy = vi.spyOn(window, "clearTimeout");
    const { unmount } = renderCounter();

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);

    clearTimeoutSpy.mockRestore();
  });
});
