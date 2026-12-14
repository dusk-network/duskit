import { render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { get } from "svelte/store";
import { beforeEach, describe, expect, it } from "vitest";

import {
  getNotificationContext,
  NOTIFICATION_STORAGE_KEY,
  NotificationProvider,
  type NotificationStore,
  notifier,
} from "../index.js";

describe("NotificationProvider", () => {
  let store: NotificationStore;

  /** Reads the provided store as any descendant would. */
  const children = createRawSnippet(() => {
    store = getNotificationContext();

    return { render: () => "<span>some text</span>" };
  });
  const getStored = (key: string) => JSON.parse(localStorage.getItem(key)!);
  const getTitles = () => get(store).map(({ title }) => title);
  const toast = (title: string) =>
    notifier.toast({ dismissable: true, title, type: "info" });

  beforeEach(() => {
    localStorage.clear();
  });

  it("should render its children and provide them a notification store persisted under the default key", () => {
    const { container } = render(NotificationProvider, { children });

    expect(container.textContent).toBe("some text");
    expect(get(store)).toStrictEqual([]);

    const item = store.add({ mode: "panel", title: "Panel", type: "success" });

    expect(getStored(NOTIFICATION_STORAGE_KEY)).toStrictEqual([
      { ...item, date: item.date.toISOString() },
    ]);
  });

  it("should render nothing without children", () => {
    expect(render(NotificationProvider).container.textContent).toBe("");
  });

  it("should restore the persisted notifications, reviving only their dates", () => {
    const date = "2024-05-20T15:25:30.000Z";
    const persisted = {
      dismissable: true,
      id: "id-1",
      mode: "toast",
      text: date,
      type: "info",
    };

    localStorage.setItem("custom", JSON.stringify([{ ...persisted, date }]));
    localStorage.setItem(
      NOTIFICATION_STORAGE_KEY,
      JSON.stringify([{ ...persisted, date: 123456789 }]),
    );

    const { unmount } = render(NotificationProvider, {
      children,
      initialNamespace: "custom",
    });

    expect(get(store)).toStrictEqual([{ ...persisted, date: new Date(date) }]);

    unmount();
    render(NotificationProvider, { children });

    expect(get(store)).toStrictEqual([{ ...persisted, date: 123456789 }]);
  });

  it("should add the notifications emitted by the notifier until it's unmounted", () => {
    const { unmount } = render(NotificationProvider, { children });

    toast("Toast");
    notifier.panel({ text: "Some text", type: "warning" });

    expect(get(store)).toStrictEqual([
      {
        date: expect.any(Date),
        dismissable: true,
        id: expect.any(String),
        mode: "panel",
        read: false,
        text: "Some text",
        type: "warning",
      },
      {
        date: expect.any(Date),
        dismissable: true,
        id: expect.any(String),
        mode: "toast",
        title: "Toast",
        type: "info",
      },
    ]);

    unmount();
    toast("Ignored");
    notifier.namespace("ignored", { clearPrevious: true, merge: true });

    expect(getTitles()).toStrictEqual([undefined, "Toast"]);
    expect(getStored(NOTIFICATION_STORAGE_KEY)).toHaveLength(2);
    expect(localStorage.getItem("ignored")).toBeNull();
  });

  it("should follow the namespace changes of the notifier, going back to its initial namespace for an empty one", () => {
    render(NotificationProvider, { children, initialNamespace: "base" });

    toast("In base");
    notifier.namespace("user", { clearPrevious: false, merge: false });

    expect(getTitles()).toStrictEqual([]);

    toast("In user");

    expect(getStored("base")).toHaveLength(1);
    expect(getStored("user")).toHaveLength(1);

    notifier.namespace("", { clearPrevious: true, merge: true });

    expect(new Set(getTitles())).toStrictEqual(new Set(["In base", "In user"]));
    expect(getStored("base")).toHaveLength(2);
    expect(localStorage.getItem("user")).toBeNull();
  });
});
