import { fireEvent, render } from "@testing-library/svelte";
import { tick } from "svelte";
import { writable } from "svelte/store";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createNotificationStore,
  NOTIFICATION_CONTEXT_KEY,
  NotificationPanel,
  type NotificationStore,
} from "../index.js";

import { itForwardsAttributes } from "./helpers.svelte.js";

describe("NotificationPanel", () => {
  let store: NotificationStore;

  beforeEach(() => {
    store = createNotificationStore(
      writable([
        {
          date: new Date(),
          dismissable: true,
          id: "id-1",
          mode: "panel",
          read: false,
          text: "Test notification text",
          title: "Test Title",
          type: "info",
        },
      ]),
    );
  });

  it("should render the notification feed only when `open` is true, always keeping the announcer in the DOM", async () => {
    const { getByRole, queryByText, rerender } = render(NotificationPanel, {
      open: false,
      store,
    });
    const announcer = getByRole("status");

    expect(queryByText("Test Title")).toBeNull();
    expect(announcer).toHaveClass("dusk-notification-panel__announcer");
    expect(announcer).toHaveAttribute("aria-live", "polite");
    expect(announcer).toHaveTextContent("You have 1 unread notifications");

    await rerender({ open: true });

    expect(queryByText("Test Title")).toBeInTheDocument();
    expect(getByRole("complementary", { hidden: true })).toHaveClass(
      "dusk-drawer--from--right",
      "dusk-drawer--size--large",
    );

    store.markAllAsRead();
    await tick();

    expect(announcer).toHaveTextContent("No unread notifications");
  });

  it("should use the store from the context and pass it to the feed if the `store` prop is not provided", () => {
    const { getByRole, getByText } = render(NotificationPanel, {
      context: new Map([[NOTIFICATION_CONTEXT_KEY, store]]),
      props: { from: "left", open: true },
    });

    expect(getByRole("status")).toHaveTextContent(
      "You have 1 unread notifications",
    );
    expect(getByText("Test Title")).toBeInTheDocument();
    expect(getByRole("complementary")).toHaveClass("dusk-drawer--from--left");
  });

  describe("with a store", () => {
    itForwardsAttributes(
      NotificationPanel,
      {
        open: true,
        get store() {
          return store;
        },
      },
      "dusk-drawer",
      "dusk-notification-panel",
    );
  });

  it("should forward the `tooltipId` to the underlying feed", () => {
    const { getByLabelText } = render(NotificationPanel, {
      open: true,
      store,
      tooltipId: "test-tooltip",
    });

    expect(getByLabelText("Close notification panel")).toHaveAttribute(
      "data-tooltip-id",
      "test-tooltip",
    );
  });

  it.each([
    [
      "the close button is clicked",
      "closebutton",
      MouseEvent,
      (closeButton: HTMLElement) => fireEvent.click(closeButton),
    ],
    [
      "clicking outside the panel",
      "outsideclick",
      MouseEvent,
      () => fireEvent.click(document.body),
    ],
    [
      "pressing the Escape key",
      "cancel",
      KeyboardEvent,
      () => fireEvent.keyDown(document.body, { key: "Escape" }),
    ],
  ])(
    "should call `oncloserequest` with the original event and its reason when %s",
    async (_, reason, EventType, requestClose) => {
      const oncloserequest = vi.fn();
      const { getByLabelText } = render(NotificationPanel, {
        oncloserequest,
        open: true,
        store,
      });

      await requestClose(getByLabelText("Close notification panel"));

      expect(oncloserequest).toHaveBeenCalledTimes(1);
      expect(oncloserequest.mock.lastCall?.[0].reason).toBe(reason);
      expect(oncloserequest.mock.lastCall?.[0].originalEvent).toBeInstanceOf(
        EventType,
      );
    },
  );

  it("should not fail when asked to close without an `oncloserequest` callback", async () => {
    render(NotificationPanel, { open: true, store });

    expect(await fireEvent.keyDown(document.body, { key: "Escape" })).toBe(
      false,
    );
  });
});
