import { mdiCheck, mdiContentCopy } from "@mdi/js";
import { fireEvent, render } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CopyButton } from "../index.js";

import { spyOnClipboardAndToasts } from "./helpers.svelte.js";

describe("CopyButton", () => {
  const { toast, writeText } = spyOnClipboardAndToasts();
  const baseProps = { name: "transaction ID", rawValue: "abc123" };
  const getIconPath = (button: HTMLElement) =>
    button.querySelector(".dusk-button__icon path")?.getAttribute("d");

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should render a tertiary icon button named after what it copies, forwarding Button props", () => {
    const { getByRole } = render(CopyButton, {
      ...baseProps,
      className: "foo",
      "data-tooltip-text": "Copy to clipboard",
      disabled: true,
      size: "small",
    });
    const button = getByRole("button", { name: "Copy transaction ID" });

    expect(button).toHaveClass(
      "dusk-copy-button",
      "foo",
      "dusk-icon-button",
      "dusk-button--size--small",
      "dusk-button--variant--tertiary",
    );
    expect(button).toHaveAttribute("data-tooltip-text", "Copy to clipboard");
    expect(button).toHaveTextContent("");
    expect(button).toBeDisabled();
    expect(getIconPath(button)).toBe(mdiContentCopy);
  });

  it("should copy the raw value and say so for a moment, while it's still the value", async () => {
    vi.useFakeTimers();

    const onCopy = vi.fn();
    const { getByRole, rerender } = render(CopyButton, {
      ...baseProps,
      label: "Copy",
      onCopy,
      variant: "secondary",
    });
    const button = getByRole("button", { name: "Copy transaction ID" });
    const status = document.querySelector('[aria-live="polite"]');

    expect(button).toHaveClass("dusk-button--variant--secondary");
    expect(status).toHaveTextContent("");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1));

    expect(writeText).toHaveBeenCalledExactlyOnceWith(baseProps.rawValue);
    expect(button).toHaveTextContent("Copied");
    expect(getIconPath(button)).toBe(mdiCheck);
    expect(status).toHaveTextContent("Copied");

    await vi.advanceTimersByTimeAsync(1500);

    expect(button).toHaveTextContent("Copy");
    expect(getIconPath(button)).toBe(mdiContentCopy);
    expect(status).toHaveTextContent("");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(onCopy).toHaveBeenCalledTimes(2));
    await rerender({ rawValue: "def456" });

    expect(button).toHaveTextContent("Copy");
    expect(getIconPath(button)).toBe(mdiContentCopy);
  });

  it("should use a custom copied label", async () => {
    const { getByRole } = render(CopyButton, {
      ...baseProps,
      copiedLabel: "Done",
      label: "Copy",
    });
    const button = getByRole("button");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(button).toHaveTextContent("Done"));
  });

  it("should clear its timer when destroyed", async () => {
    vi.useFakeTimers();

    const { getByRole, unmount } = render(CopyButton, baseProps);
    const button = getByRole("button");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(getIconPath(button)).toBe(mdiCheck));

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('should show a "toast" if the copy fails, and not say it copied', async () => {
    const onCopy = vi.fn();

    writeText.mockRejectedValueOnce(
      new DOMException("some error message", "NotAllowedError"),
    );

    const { getByRole } = render(CopyButton, { ...baseProps, onCopy });

    await fireEvent.click(getByRole("button"));
    await vi.waitFor(() =>
      expect(toast).toHaveBeenCalledExactlyOnceWith({
        dismissable: false,
        text: "Clipboard access denied",
        title: "Not allowed",
        type: "error",
      }),
    );

    expect(onCopy).not.toHaveBeenCalled();
    expect(getIconPath(getByRole("button"))).toBe(mdiContentCopy);
  });
});
