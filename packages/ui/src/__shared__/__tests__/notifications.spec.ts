import { get, writable } from "svelte/store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createNotificationStore,
  type NotificationItem,
  type NotificationPanelItem,
} from "../../index.js";

describe("createNotificationStore", () => {
  const baseDate = new Date(2024, 4, 20, 15, 25, 30);
  const toast = (id: string, dismissable = true): NotificationItem => ({
    date: baseDate,
    dismissable,
    id,
    mode: "toast",
    type: "info",
  });
  const panel = (id: string, read: boolean, date = baseDate) =>
    ({
      date,
      dismissable: true,
      id,
      mode: "panel",
      read,
      type: "warning",
    }) satisfies NotificationPanelItem;
  const baseData = [
    toast("id-1"),
    panel("id-2", false),
    toast("id-3", false),
    panel("id-4", false),
    panel("id-5", true),
  ];
  const createStore = (data = baseData) =>
    createNotificationStore(writable(data));
  const getIds = (items: NotificationItem[]) => items.map(({ id }) => id);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(baseDate);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should expose the injected store, with derived stores for its panels, its toasts and their counts", () => {
    const store = createStore();

    expect(get(store)).toStrictEqual(baseData);
    expect(getIds(get(store.panels))).toStrictEqual(["id-2", "id-4", "id-5"]);
    expect(getIds(get(store.toasts))).toStrictEqual(["id-1", "id-3"]);
    expect(get(store.panelCount)).toBe(3);
    expect(get(store.unreadCount)).toBe(2);
  });

  it("should expose a method to add a new notification on top, generating its `id` and `date` and the panel specific properties", () => {
    const store = createStore([]);
    const panelInput = {
      mode: "panel",
      title: "Test",
      type: "success",
    } as const;
    const toastInput = {
      dismissable: false,
      mode: "toast",
      type: "error",
    } as const;
    const addedPanel = store.add(panelInput);
    const addedToast = store.add(toastInput);

    expect(addedPanel).toStrictEqual({
      ...panelInput,
      date: baseDate,
      dismissable: true,
      id: expect.any(String),
      read: false,
    });
    expect(addedToast).toStrictEqual({
      ...toastInput,
      date: baseDate,
      id: expect.any(String),
    });
    expect(addedToast.id).not.toBe(addedPanel.id);
    expect(get(store)).toStrictEqual([addedToast, addedPanel]);
  });

  it.each([
    ["clear", [], []],
    ["clearPanels", [], ["id-1", "id-3"]],
    ["clearToasts", [], ["id-2", "id-4", "id-5"]],
    ["remove", ["id-2"], ["id-1", "id-3", "id-4", "id-5"]],
    ["remove", ["non-existent"], ["id-1", "id-2", "id-3", "id-4", "id-5"]],
  ] as const)(
    "should expose the `%s` method to remove notifications, with the arguments %j",
    (method, args, expectedIds) => {
      const store = createStore();

      // @ts-expect-error each method gets its own arguments
      store[method](...args);

      expect(getIds(get(store))).toStrictEqual(expectedIds);
    },
  );

  it("should expose a method to return a specific notification by its `id`", () => {
    const store = createStore();

    expect(store.get("id-2")).toBe(baseData[1]);
    expect(store.get("non-existent")).toBeUndefined();
  });

  it.each([
    ["markAsRead", ["id-2"], ["id-4"]],
    ["markAsRead", ["id-1"], ["id-2", "id-4"]],
    ["markAllAsRead", [], []],
  ] as const)(
    "should expose the `%s` method to mark panels as read, with the arguments %j",
    (method, args, expectedUnreadIds) => {
      const store = createStore();

      // @ts-expect-error each method gets its own arguments
      store[method](...args);

      expect(
        getIds(get(store.panels).filter(({ read }) => !read)),
      ).toStrictEqual(expectedUnreadIds);

      // toasts have no read state
      expect(get(store.toasts)).toStrictEqual([baseData[0], baseData[2]]);
    },
  );

  describe("State merging and namespace transitions", () => {
    const older = panel("1", false, new Date("2026-01-01T10:00:00Z"));
    const middle = panel("2", false, new Date("2026-01-01T11:00:00Z"));
    const newer = panel("3", false, new Date("2026-01-01T12:00:00Z"));
    const updatedMiddle = { ...middle, date: newer.date, read: true };
    const correctedMiddle = { ...middle, date: older.date, read: true };
    const mergeScenarios: [string, ...NotificationItem[][]][] = [
      [
        "new items into an empty state, sorting them by date descending",
        [],
        [older, newer, middle],
        [newer, middle, older],
      ],
      [
        "new items into an existing state, keeping the descending order",
        [middle],
        [newer, older],
        [newer, middle, older],
      ],
      [
        "an incoming item over the current one with the same id, sorting it by its newer date",
        [older, middle],
        [updatedMiddle],
        [updatedMiddle, older],
      ],
      [
        "an incoming item over the current one with the same id, even if it has an older date",
        [middle, newer],
        [correctedMiddle],
        [newer, correctedMiddle],
      ],
      ["an empty array, keeping the existing state", [older], [], [older]],
    ];

    it.each(mergeScenarios)(
      "should merge %s, both directly and through the transition strategy",
      (_, current, incoming, expected) => {
        const store = createStore(current);
        const transitionStrategy = vi.fn();

        store.merge(incoming);
        createNotificationStore(
          writable([]),
          transitionStrategy,
        ).changeNamespace("new-ns", { clearPrevious: true, merge: true });

        expect(get(store)).toStrictEqual(expected);
        expect(transitionStrategy).toHaveBeenCalledExactlyOnceWith("new-ns", {
          clearOldKey: true,
          merger: expect.any(Function),
        });
        expect(
          transitionStrategy.mock.calls[0][1].merger(current, incoming),
        ).toStrictEqual(expected);
      },
    );

    it("should merge with a custom merger when it receives one", () => {
      const store = createStore([older]);

      store.merge([newer], (current, incoming) => [...current, ...incoming]);

      expect(get(store)).toStrictEqual([older, newer]);
    });

    it("should call the transition strategy without a merger if the merge option is disabled", () => {
      const transitionStrategy = vi.fn();
      const store = createNotificationStore(writable([]), transitionStrategy);

      store.changeNamespace("new-ns", { clearPrevious: false, merge: false });

      expect(transitionStrategy).toHaveBeenCalledExactlyOnceWith("new-ns", {
        clearOldKey: false,
        merger: undefined,
      });
    });

    it.each([
      [true, [older]],
      [false, []],
    ])(
      "should handle a namespace change in memory without a transition strategy when the merge option is %s",
      (merge, expected) => {
        const store = createStore([older]);

        store.changeNamespace("new-ns", { clearPrevious: false, merge });

        expect(get(store)).toStrictEqual(expected);
      },
    );
  });
});
