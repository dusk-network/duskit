import { fireEvent } from "@testing-library/svelte";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { Notification } from "../index.js";
import { getAsHTMLElement, textSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Notification", () => {
  vi.useFakeTimers();

  const baseDate = new Date(2024, 4, 20, 15, 25, 30);
  const basePanelProps = {
    date: new Date(baseDate.getTime() - 10_000),
    dismissable: false,
    mode: "panel",
    read: true,
    type: "info",
  };
  const baseToastProps = {
    ...basePanelProps,
    decayProgress: 50,
    mode: "toast",
  };

  beforeEach(() => {
    vi.setSystemTime(baseDate);
  });

  afterEach(async () => {
    await vi.runOnlyPendingTimersAsync();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render the component, with its buttons only when it's unread or dismissable", async () => {
    const { queryByLabelText, rerender, root } = mount(
      Notification,
      basePanelProps,
    );

    expect(root).toMatchSnapshot();
    expect(root).not.toHaveClass("dusk-notification--unread");
    expect(queryByLabelText("Mark as read")).toBeNull();
    expect(queryByLabelText("Dismiss")).toBeNull();

    await rerender({ dismissable: true, read: false });

    expect(queryByLabelText("Mark as read")).toBeInTheDocument();
    expect(queryByLabelText("Dismiss")).toBeInTheDocument();
    expect(root).toHaveClass("dusk-notification--unread");
    expect(root.querySelector("footer > strong")).toHaveTextContent("UNREAD");
  });

  it("should render custom text, title, and icon path when provided, and its children instead of the text", async () => {
    const { rerender, root } = mount(Notification, {
      ...basePanelProps,
      iconPath: "M1 1h22v22H1z",
      text: "Custom body text",
      title: "Custom Title",
    });
    const content = getAsHTMLElement(root, ".dusk-notification__content");

    expect(root.querySelector("header > strong")).toHaveTextContent(
      "Custom Title",
    );
    expect(content.textContent).toBe("Custom body text");
    expect(root.querySelector(".dusk-notification__body path")).toHaveAttribute(
      "d",
      "M1 1h22v22H1z",
    );

    await rerender({ children: textSnippet("some content") });

    expect(content.textContent).toBe("some content");
  });

  itForwardsAttributes(Notification, basePanelProps, "dusk-notification");

  it.each([
    ["toast", "error", "alert"],
    ["toast", "info", "status"],
    ["toast", "success", "status"],
    ["toast", "warning", "alert"],
    ["panel", "error", null],
    ["panel", "info", null],
    ["panel", "success", null],
    ["panel", "warning", null],
  ])(
    "should apply the CSS classes and the accessibility role for the mode %s and the type %s",
    (mode, type, expectedRole) => {
      const { root } = mount(Notification, { ...baseToastProps, mode, type });

      expect(root).toHaveClass(
        `dusk-notification--mode--${mode}`,
        `dusk-notification--type--${type}`,
      );
      expect(root.getAttribute("role")).toBe(expectedRole);
    },
  );

  it("should call `onmarkasread` and `ondismiss` when their buttons are clicked", async () => {
    const ondismiss = vi.fn();
    const onmarkasread = vi.fn();
    const { getByLabelText } = mount(Notification, {
      ...basePanelProps,
      dismissable: true,
      ondismiss,
      onmarkasread,
      read: false,
    });

    await fireEvent.click(getByLabelText("Mark as read"));

    expect(onmarkasread).toHaveBeenCalledExactlyOnceWith();
    expect(ondismiss).not.toHaveBeenCalled();

    await fireEvent.click(getByLabelText("Dismiss"));

    expect(ondismiss).toHaveBeenCalledExactlyOnceWith();
  });

  it("should not fail without callbacks for its buttons", async () => {
    const { getByLabelText } = mount(Notification, {
      ...basePanelProps,
      dismissable: true,
      read: false,
    });

    await fireEvent.click(getByLabelText("Mark as read"));
    await fireEvent.click(getByLabelText("Dismiss"));
  });

  it("should accept a tooltip id for its buttons, applying a reduced tooltip delay only for toast notifications", async () => {
    const { getByLabelText, queryByLabelText, rerender } = mount(Notification, {
      ...baseToastProps,
      dismissable: true,
    });

    expect(getByLabelText("Dismiss")).not.toHaveAttribute("data-tooltip-id");
    expect(getByLabelText("Dismiss")).toHaveAttribute(
      "data-tooltip-delay-show",
      "200",
    );
    expect(queryByLabelText("Mark as read")).toBeNull();

    await rerender({
      ...basePanelProps,
      dismissable: true,
      read: false,
      tooltipId: "my-tooltip",
    });

    for (const label of ["Dismiss", "Mark as read"]) {
      const button = getByLabelText(label);

      expect(button).toHaveAttribute("data-tooltip-id", "my-tooltip");
      expect(button).not.toHaveAttribute("data-tooltip-delay-show");
    }
  });

  it.each([
    "mouseEnter",
    "mouseLeave",
    "pointerCancel",
    "pointerDown",
    "pointerEnter",
    "pointerLeave",
    "pointerUp",
  ] as const)(
    "should forward the %s event from the root element",
    async (eventName) => {
      const handler = vi.fn();
      const { root } = mount(Notification, {
        ...basePanelProps,
        [`on${eventName.toLowerCase()}`]: handler,
      });

      await fireEvent[eventName](root);

      expect(handler).toHaveBeenCalledOnce();
    },
  );

  it('should render the `ProgressBar` component and omit the date block when mode is "toast"', () => {
    const { root } = mount(Notification, baseToastProps);
    const footer = getAsHTMLElement(root, ".dusk-notification__footer");

    expect(footer.querySelector("time")).toBeNull();
    expect(footer.querySelector(".dusk-progress-bar")).toHaveAttribute(
      "dir",
      "rtl",
    );
  });

  it('should update the relative time automatically when mode is "panel" and the date is recent', async () => {
    const { root } = mount(Notification, basePanelProps);
    const time = getAsHTMLElement(root, "footer > time.dusk-relative-time");

    expect(time.textContent).toBe("10 seconds ago");

    await vi.advanceTimersByTimeAsync(1000);

    expect(time.textContent).toBe("11 seconds ago");
  });

  it('should render a static formatted date when mode is "panel" and the date exceeds the recent threshold', async () => {
    // Three days ago, one more than the threshold
    const date = new Date(baseDate.getTime() - 1000 * 60 * 60 * 24 * 3);
    const { rerender, root } = mount(Notification, {
      ...basePanelProps,
      date,
      locale: "en-US",
    });
    const time = getAsHTMLElement(root, "footer > time");

    expect(time).not.toHaveClass("dusk-relative-time");
    expect(time).toHaveAttribute("datetime", date.toISOString());
    expect(time.textContent).toBe("May 17, 2024");

    await rerender({ locale: "it-IT" });

    expect(time.textContent).toBe("17 mag 2024");
  });
});
