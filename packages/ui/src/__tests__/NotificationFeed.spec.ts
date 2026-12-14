import { fireEvent, render } from "@testing-library/svelte";
import { writable } from "svelte/store";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  createNotificationStore,
  NOTIFICATION_CONTEXT_KEY,
  NotificationFeed,
  type NotificationPanelItem,
  type NotificationStore,
} from "../index.js";

import { itForwardsAttributes } from "./helpers.svelte.js";

describe("NotificationFeed", () => {
  const baseDate = new Date(2024, 4, 20, 15, 25, 30);
  const baseData: NotificationPanelItem[] = [
    {
      date: new Date(baseDate.getTime() - 1000),
      dismissable: true,
      id: "id-1",
      mode: "panel",
      read: false,
      text: "Unread notification text",
      title: "Title 1",
      type: "info",
    },
    {
      date: new Date(baseDate.getTime() - 2000),
      dismissable: true,
      id: "id-2",
      mode: "panel",
      read: true,
      text: "Read notification text",
      title: "Title 2",
      type: "success",
    },
  ];
  const ownActionLabels = ["Clear all notifications", "Mark all as read"];

  let store: NotificationStore;

  vi.useFakeTimers();

  beforeEach(() => {
    vi.setSystemTime(baseDate);
    store = createNotificationStore(writable(baseData));
  });

  afterEach(async () => {
    await vi.runOnlyPendingTimersAsync();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render the notifications with a summary, and follow the store down to the empty state and back", async () => {
    const { container, getByLabelText, getByText, queryByText } = render(
      NotificationFeed,
      { store },
    );
    const header = container.querySelector("header");

    expect(header).toHaveTextContent("Showing 2 notifications, 1 unread.");
    expect(getByText("Title 1")).toBeInTheDocument();
    expect(getByText("Title 2")).toBeInTheDocument();
    expect(queryByText("You have no notifications.")).toBeNull();

    for (const label of ownActionLabels) {
      expect(getByLabelText(label)).toBeEnabled();
      expect(getByLabelText(label)).not.toHaveAttribute(
        "data-tooltip-disabled",
      );
    }

    store.clearPanels();
    await vi.advanceTimersByTimeAsync(1000);

    expect(header).not.toHaveTextContent("Showing");
    expect(queryByText("Title 1")).toBeNull();
    expect(getByText("You have no notifications.")).toBeInTheDocument();

    for (const label of ownActionLabels) {
      expect(getByLabelText(label)).toBeDisabled();
      expect(getByLabelText(label)).toHaveAttribute(
        "data-tooltip-disabled",
        "true",
      );
    }

    store.add({ mode: "panel", text: "Some text", title: "New", type: "info" });
    await vi.advanceTimersByTimeAsync(1000);

    expect(header).toHaveTextContent("Showing 1 notifications, 1 unread.");
    expect(getByText("New")).toBeInTheDocument();
    expect(queryByText("You have no notifications.")).toBeNull();
  });

  it("should use the store from the context when the `store` prop is missing or gets removed", async () => {
    const otherStore = createNotificationStore(writable([]));
    const { getByText, queryByText, rerender } = render(NotificationFeed, {
      context: new Map([[NOTIFICATION_CONTEXT_KEY, store]]),
      props: {},
    });

    expect(getByText("Title 1")).toBeInTheDocument();

    await rerender({ store: otherStore });
    await vi.advanceTimersByTimeAsync(1000);

    expect(queryByText("Title 1")).toBeNull();

    await rerender({ store: undefined });
    await vi.advanceTimersByTimeAsync(1000);

    expect(getByText("Title 1")).toBeInTheDocument();
  });

  it("should throw without both the `store` prop and a notification context", () => {
    expect(() => render(NotificationFeed)).toThrow(
      "`getNotificationContext` must be used within a `NotificationProvider`",
    );
  });

  describe("root element", () => {
    itForwardsAttributes(
      NotificationFeed,
      {
        get store() {
          return store;
        },
      },
      "dusk-notification-feed",
    );
  });

  it.each([
    ["Clear all notifications", "clearPanels", []],
    ["Mark all as read", "markAllAsRead", []],
    ["Dismiss", "remove", ["id-1"]],
    ["Mark as read", "markAsRead", ["id-1"]],
  ] as const)(
    "should call the `%s` button's store method \"%s\" when it's clicked",
    async (label, method, expectedArgs) => {
      const methodSpy = vi.spyOn(store, method);
      const { getAllByLabelText } = render(NotificationFeed, { store });

      await fireEvent.click(getAllByLabelText(label)[0]);

      expect(methodSpy).toHaveBeenCalledExactlyOnceWith(...expectedArgs);
    },
  );

  it("should pass the `tooltipId` and the `locale` to its own buttons and down to the `Notification` components", async () => {
    const oldDate = new Date(2024, 0, 15);
    const { container, getAllByRole, rerender } = render(NotificationFeed, {
      store: createNotificationStore(
        writable([{ ...baseData[0], date: oldDate }]),
      ),
    });
    const buttons = getAllByRole("button");

    expect(buttons).toHaveLength(4);
    expect(container.querySelector("time")).toHaveTextContent(
      new Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(oldDate),
    );

    for (const button of buttons) {
      expect(button).not.toHaveAttribute("data-tooltip-id");
    }

    await rerender({ locale: "it-IT", tooltipId: "my-tooltip" });

    expect(container.querySelector("time")).toHaveTextContent("15 gen 2024");

    for (const button of buttons) {
      expect(button).toHaveAttribute("data-tooltip-id", "my-tooltip");
    }
  });

  it("should render the extra actions after its own ones, calling their `onClick` when clicked", async () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(NotificationFeed, {
      extraActions: [
        { iconPath: "M1 1", label: "Action 1", onClick },
        { disabled: true, iconPath: "M2 2", label: "Action 2", onClick },
      ],
      store,
      tooltipId: "test-tooltip",
    });
    const [action1, action2] = ["Action 1", "Action 2"].map((label) =>
      getByLabelText(label),
    );

    for (const [idx, action] of [action1, action2].entries()) {
      expect(action).toHaveAttribute("data-tooltip-id", "test-tooltip");
      expect(action).toHaveAttribute("data-tooltip-text", `Action ${idx + 1}`);
      expect(action.querySelector("path")).toHaveAttribute(
        "d",
        `M${idx + 1} ${idx + 1}`,
      );
    }

    expect(action1).toBeEnabled();
    expect(action1).not.toHaveAttribute("data-tooltip-disabled");
    expect(action1).not.toHaveClass("dusk-notification-feed__header-button");
    expect(action2).toBeDisabled();
    expect(action2).toHaveAttribute("data-tooltip-disabled", "true");
    expect(
      getByLabelText("Mark all as read").compareDocumentPosition(action1),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    await fireEvent.click(action1);

    expect(onClick).toHaveBeenCalledOnce();
    expect(onClick.mock.lastCall?.[0]).toBeInstanceOf(MouseEvent);
  });

  it("should ignore `extraActions` if it is not an array", () => {
    const { queryByLabelText } = render(NotificationFeed, {
      // @ts-expect-error: Testing invalid input
      extraActions: { label: "Invalid" },
      store,
    });

    expect(queryByLabelText("Invalid")).toBeNull();
  });
});
