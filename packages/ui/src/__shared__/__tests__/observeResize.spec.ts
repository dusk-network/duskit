import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("observeResize", () => {
  let observeResize: typeof import("../observeResize.js").observeResize;
  let resize: ((...targets: Element[]) => void) | undefined;

  const disconnectMock = vi.fn();
  const observeMock = vi.fn();
  const unobserveMock = vi.fn();
  const createElements = () =>
    [1, 2, 3].map(() => document.createElement("div"));

  beforeEach(async () => {
    // a fresh module per test, as it keeps the shared observer and its subscribers
    vi.resetModules();
    resize = undefined;
    vi.stubGlobal(
      "ResizeObserver",
      class MockResizeObserver {
        constructor(callback: ResizeObserverCallback) {
          resize = (...targets) =>
            callback(
              targets.map((target) => ({ target }) as ResizeObserverEntry),
              this,
            );
        }

        disconnect = disconnectMock;
        observe = observeMock;
        unobserve = unobserveMock;
      },
    );
    ({ observeResize } = await import("../observeResize.js"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("should return a noop function and prevent initialization if window is undefined (SSR)", () => {
    vi.stubGlobal("window", undefined);

    const unobserve = observeResize(document.createElement("div"), vi.fn());

    unobserve();

    expect(resize).toBeUndefined();
    expect(observeMock).not.toHaveBeenCalled();
    expect(unobserveMock).not.toHaveBeenCalled();
  });

  it("should lazily create a single observer and route its entries to the callbacks of each element", () => {
    const [elementA, elementB, elementC] = createElements();
    const callbacks = [vi.fn(), vi.fn(), vi.fn()];

    expect(resize).toBeUndefined();

    observeResize(elementA, callbacks[0]);

    const firstResize = resize;

    observeResize(elementB, callbacks[1]);
    observeResize(elementC, callbacks[2]);

    expect(resize).toBe(firstResize);
    expect(observeMock.mock.calls).toStrictEqual([
      [elementA],
      [elementB],
      [elementC],
    ]);

    resize?.(elementA, elementB, document.createElement("div"));

    expect(callbacks[0]).toHaveBeenCalledExactlyOnceWith({ target: elementA });
    expect(callbacks[1]).toHaveBeenCalledExactlyOnceWith({ target: elementB });
    expect(callbacks[2]).not.toHaveBeenCalled();
  });

  it("should stop observing an unsubscribed element, disconnecting the observer with its last subscriber and creating a new one afterwards", () => {
    const [elementA, elementB] = createElements();
    const callbackA = vi.fn();
    const unobserveA = observeResize(elementA, callbackA);
    const unobserveB = observeResize(elementB, vi.fn());
    const firstResize = resize;

    // only the first call counts
    unobserveA();
    unobserveA();
    unobserveA();
    resize?.(elementA);

    expect(unobserveMock).toHaveBeenCalledExactlyOnceWith(elementA);
    expect(callbackA).not.toHaveBeenCalled();
    expect(disconnectMock).not.toHaveBeenCalled();

    unobserveB();

    expect(unobserveMock).toHaveBeenLastCalledWith(elementB);
    expect(disconnectMock).toHaveBeenCalledTimes(1);

    observeResize(elementA, callbackA);

    expect(resize).not.toBe(firstResize);
  });

  it("should handle multiple independent subscriptions to the same DOM element", () => {
    const element = document.createElement("div");
    const callbackA = vi.fn();
    const callbackB = vi.fn();
    const unobserveA = observeResize(element, callbackA);
    const unobserveB = observeResize(element, callbackB);

    resize?.(element);

    expect(observeMock).toHaveBeenCalledTimes(1);
    expect(callbackA).toHaveBeenCalledTimes(1);
    expect(callbackB).toHaveBeenCalledTimes(1);

    unobserveA();
    resize?.(element);

    // the element is observed until its last callback is gone
    expect(unobserveMock).not.toHaveBeenCalled();
    expect(callbackA).toHaveBeenCalledTimes(1);
    expect(callbackB).toHaveBeenCalledTimes(2);

    unobserveB();

    expect(unobserveMock).toHaveBeenCalledTimes(1);
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });
});
