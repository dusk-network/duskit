import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { RelativeTime } from "../index.js";

import {
  itForwardsAttributes,
  mount,
  reactiveSnippet,
} from "./helpers.svelte.js";

describe("RelativeTime", () => {
  vi.useFakeTimers();

  const baseDate = new Date(2024, 4, 20, 15, 25, 30);
  const baseProps = { date: new Date(baseDate.getTime() - 20_000) };

  beforeEach(() => {
    vi.setSystemTime(baseDate);
  });

  afterEach(async () => {
    await vi.runOnlyPendingTimersAsync();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render the relative time of the given date and should not update it by default", async () => {
    const { root } = mount(RelativeTime, baseProps);

    expect(root).toMatchSnapshot();
    expect(root).toHaveAttribute("datetime", baseProps.date.toISOString());
    expect(root.textContent).toBe("20 seconds ago");

    await vi.advanceTimersByTimeAsync(10000);

    expect(root.textContent).toBe("20 seconds ago");
  });

  itForwardsAttributes(RelativeTime, baseProps, "dusk-relative-time");

  it('should update the relative time every second if the `autoRefresh` property is set to `true` and the time factor is "second"', async () => {
    const { root } = mount(RelativeTime, { ...baseProps, autoRefresh: true });

    expect(root.textContent).toBe("20 seconds ago");

    await vi.advanceTimersByTimeAsync(1000);

    expect(root.textContent).toBe("21 seconds ago");

    await vi.advanceTimersByTimeAsync(1000);

    expect(root.textContent).toBe("22 seconds ago");
  });

  it("should adapt the refresh interval based on the relative time unit factor", async () => {
    const { root } = mount(RelativeTime, {
      autoRefresh: true,
      date: new Date(Date.now() - 120_000),
    });

    expect(root.textContent).toBe("2 minutes ago");

    // If the timer were still firing every second, at the +31s mark the
    // distance of 151000ms would be rounded up to "3 minutes ago": the
    // unchanged text confirms the component is "napping" for a minute.
    await vi.advanceTimersByTimeAsync(31000);

    expect(root.textContent).toBe("2 minutes ago");

    // The remaining 29 seconds cross the minute threshold, verifying that
    // the extended timer eventually wakes up.
    await vi.advanceTimersByTimeAsync(29000);

    expect(root.textContent).toBe("3 minutes ago");
  });

  it("should dynamically scale the interval as time passes without requiring the `date` prop to change", async () => {
    const { root } = mount(RelativeTime, {
      autoRefresh: true,
      date: new Date(baseDate.getTime() - 59 * 60 * 1000),
    });
    const setTimeoutSpy = vi.spyOn(window, "setTimeout");

    // Advance 1 minute to cross the threshold into hours
    await vi.advanceTimersByTimeAsync(60 * 1000);

    expect(root.textContent).toBe("1 hour ago");
    // The interval should have scaled up to the hour factor
    expect(setTimeoutSpy).toHaveBeenLastCalledWith(
      expect.any(Function),
      3600000,
    );

    setTimeoutSpy.mockRestore();
  });

  it("should pass the relative time to custom children", async () => {
    const { rerender, root } = mount(RelativeTime, {
      ...baseProps,
      autoRefresh: true,
      children: reactiveSnippet((time) => `The relative time now is ${time}`),
    });

    expect(root.textContent).toBe("The relative time now is 20 seconds ago");

    await vi.advanceTimersByTimeAsync(1000);

    expect(root.textContent).toBe("The relative time now is 21 seconds ago");

    // The refresh stops with the flag
    await rerender({ autoRefresh: false });
    await vi.advanceTimersByTimeAsync(1000);

    expect(root.textContent).toBe("The relative time now is 21 seconds ago");
  });

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(RelativeTime, baseProps);

    await vi.advanceTimersByTimeAsync(1000 * 60 * 60);

    const date = new Date();

    await rerender({ autoRefresh: true, className: "baz", date });

    expect(root).toHaveClass("baz");
    expect(root).toHaveAttribute("datetime", date.toISOString());
    expect(root.textContent).toBe("now");

    await vi.advanceTimersByTimeAsync(1000);

    expect(root.textContent).toBe("1 second ago");

    // A new date triggers an immediate update, even while the auto-refresh
    // loop is active, and the loop goes on with the new date
    const anotherDate = new Date(Date.now() - 5 * 60 * 1000);

    await rerender({ date: anotherDate });

    expect(root).toHaveAttribute("datetime", anotherDate.toISOString());
    expect(root.textContent).toBe("5 minutes ago");

    await vi.advanceTimersByTimeAsync(60 * 1000);

    expect(root.textContent).toBe("6 minutes ago");
  });

  it("should react to date prop changes when `autoRefresh` is disabled", async () => {
    const { rerender, root } = mount(RelativeTime, baseProps);

    await rerender({ date: new Date(baseDate.getTime() - 60 * 1000) });

    expect(root.textContent).toBe("1 minute ago");
  });
});
