import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/svelte";
import { mdiCheck, mdiContentCopy } from "@mdi/js";

import { CopyButton, notifier } from "../..";

describe("CopyButton", () => {
  const toastSpy = vi.spyOn(notifier, "toast").mockImplementation(() => {});

  let needsCleanup = false;

  if (!("clipboard" in navigator)) {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => {} },
    });

    needsCleanup = true;
  }

  const writeTextSpy = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue(undefined);

  const baseProps = { name: "transaction ID", rawValue: "abc123" };

  /** @param {HTMLElement} button */
  const getIconPath = (button) =>
    button.querySelector(".dusk-button__icon path")?.getAttribute("d");

  afterEach(() => {
    cleanup();
    toastSpy.mockClear();
    writeTextSpy.mockClear();
    vi.useRealTimers();
  });

  afterAll(() => {
    toastSpy.mockRestore();
    writeTextSpy.mockRestore();

    if (needsCleanup) {
      // @ts-expect-error in this case we made it configurable
      delete navigator.clipboard;
    }
  });

  it("should render a tertiary icon button named after what it copies, forwarding Button props", () => {
    const { getByRole } = render(CopyButton, {
      props: {
        ...baseProps,
        className: "foo",
        "data-tooltip-text": "Copy to clipboard",
        disabled: true,
        size: "small",
      },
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
      props: { ...baseProps, label: "Copy", onCopy, variant: "secondary" },
    });
    const button = getByRole("button", { name: "Copy transaction ID" });
    const status = /** @type {HTMLElement} */ (
      document.querySelector('[aria-live="polite"]')
    );

    expect(button).toHaveClass("dusk-button--variant--secondary");
    expect(status).toHaveTextContent("");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(onCopy).toHaveBeenCalledTimes(1));

    expect(writeTextSpy).toHaveBeenCalledExactlyOnceWith(baseProps.rawValue);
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
      props: { ...baseProps, copiedLabel: "Done", label: "Copy" },
    });
    const button = getByRole("button");

    await fireEvent.click(button);

    await vi.waitFor(() => expect(button).toHaveTextContent("Done"));
  });

  it("should clear its timer when destroyed", async () => {
    vi.useFakeTimers();

    const { getByRole, unmount } = render(CopyButton, { props: baseProps });
    const button = getByRole("button");

    await fireEvent.click(button);
    await vi.waitFor(() => expect(getIconPath(button)).toBe(mdiCheck));

    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('should show a "toast" if the copy fails, and not say it copied', async () => {
    const error = new DOMException("some error message", "NotAllowedError");
    const onCopy = vi.fn();

    writeTextSpy.mockRejectedValueOnce(error);

    const { getByRole } = render(CopyButton, {
      props: { ...baseProps, onCopy },
    });

    await fireEvent.click(getByRole("button"));
    await vi.waitFor(() =>
      expect(toastSpy).toHaveBeenCalledExactlyOnceWith({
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
