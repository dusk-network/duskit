import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  NOTIFICATION_EVENT_KEY,
  NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
  notifier,
} from "../../index.js";
import { notifyCopyError } from "../notifier.js";

describe("notifier", () => {
  const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
  const listener = vi.fn();
  const getDetails = () => listener.mock.calls.map(([event]) => event.detail);

  beforeEach(() => {
    notifier.addEventListener(NOTIFICATION_EVENT_KEY, listener);
    notifier.addEventListener(
      NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
      listener,
    );
  });

  afterEach(() => {
    notifier.removeEventListener(NOTIFICATION_EVENT_KEY, listener);
    notifier.removeEventListener(
      NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
      listener,
    );
    vi.clearAllMocks();
  });

  it.each([
    ["panel", { text: "Operation completed", type: "success" }],
    ["toast", { dismissable: false, timeout: 5000, type: "error" }],
  ] as const)(
    'should expose a method that emits a `CustomEvent` with mode "%s"',
    (mode, data) => {
      // @ts-expect-error each mode gets its own payload
      notifier[mode](data);

      const event = listener.mock.lastCall?.[0];

      expect(listener).toHaveBeenCalledTimes(1);
      expect(event).toBeInstanceOf(CustomEvent);
      expect(event.type).toBe(NOTIFICATION_EVENT_KEY);
      expect(event.detail).toStrictEqual({ ...data, mode });
    },
  );

  it("should dispatch a namespace change event with the provided name and options", () => {
    const options = { clearPrevious: true, merge: false };

    notifier.namespace("wallet-123", options);

    const event = listener.mock.lastCall?.[0];

    expect(listener).toHaveBeenCalledTimes(1);
    expect(event).toBeInstanceOf(CustomEvent);
    expect(event.type).toBe(NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY);
    expect(event.detail).toStrictEqual({ namespace: "wallet-123", options });
  });

  describe("`bounded` method", () => {
    it("should return an object strictly exposing only `panel` and `toast` methods", () => {
      expect(notifier.bounded(() => "user-1")).toStrictEqual({
        panel: expect.any(Function),
        toast: expect.any(Function),
      });
    });

    it.each([
      ["the same string", "user-1", "user-1"],
      ["`-0` and `+0`", -0, +0],
      ["`NaN`", NaN, NaN],
    ])(
      "should dispatch the event if the identity remains %s, applying the `SameValueZero` logic",
      (_, initialIdentity, laterIdentity) => {
        let identity = initialIdentity;

        const bound = notifier.bounded(() => identity);

        identity = laterIdentity;
        bound.toast({ dismissable: false, type: "info" });
        bound.panel({ type: "success" });

        expect(getDetails()).toStrictEqual([
          { dismissable: false, mode: "toast", type: "info" },
          { mode: "panel", type: "success" },
        ]);
        expect(consoleWarnSpy).not.toHaveBeenCalled();
      },
    );

    it("should discard the notification and log a warning if the identity has changed", () => {
      let identity = "user-1";

      const bound = notifier.bounded(() => identity);

      identity = "user-2";
      bound.toast({ dismissable: false, type: "error" });
      bound.panel({ type: "warning" });

      expect(listener).not.toHaveBeenCalled();
      expect(consoleWarnSpy.mock.calls).toStrictEqual([
        [
          'Notification discarded: identity context changed before dispatching "toast"',
        ],
        [
          'Notification discarded: identity context changed before dispatching "panel"',
        ],
      ]);
    });
  });

  it.each([
    [
      new DOMException("Denied by the user agent", "NotAllowedError"),
      { text: "Clipboard access denied", title: "Not allowed" },
    ],
    [new Error("some error"), { text: "some error", title: "Error" }],
    ["some reason", { text: "some reason", title: "Error" }],
  ])(
    "should toast why a clipboard write failed with %s",
    (reason, expected) => {
      notifyCopyError(reason);

      expect(getDetails()).toStrictEqual([
        { dismissable: false, mode: "toast", ...expected, type: "error" },
      ]);
    },
  );
});
