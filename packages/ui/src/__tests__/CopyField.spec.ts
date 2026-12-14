import { mdiContentCopy } from "@mdi/js";
import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { CopyField } from "../index.js";
import { getAsHTMLElement } from "../test-helpers/index.js";

import {
  itForwardsAttributes,
  mount,
  spyOnClipboardAndToasts,
} from "./helpers.svelte.js";

describe("CopyField", () => {
  const { toast, writeText } = spyOnClipboardAndToasts();
  const baseProps = {
    displayValue: "1,234,567",
    name: "Sample Information",
    rawValue: "1234567",
  };

  function mountCopyField(props = {}) {
    const result = mount(CopyField, { ...baseProps, ...props });

    return {
      ...result,
      copyButton: getAsHTMLElement(result.root, ".dusk-copy-field__button"),
      textbox: getAsHTMLElement(result.root, ".dusk-copy-field__content"),
    };
  }

  const successToast = (name: string) => ({
    dismissable: false,
    iconPath: mdiContentCopy,
    text: `${name} copied to clipboard`,
    timeout: 2000,
    title: "Success",
    type: "success",
  });

  it("should render the `CopyField` component", () => {
    expect(mountCopyField().root).toMatchSnapshot();
  });

  itForwardsAttributes(CopyField, baseProps, "dusk-copy-field");

  it("should be able to render the `CopyField` component with the copy button disabled", () => {
    const { copyButton, root, textbox } = mountCopyField({ disabled: true });

    expect(root).not.toHaveAttribute("aria-disabled");
    expect(root).toHaveClass("dusk-copy-field--disabled");
    expect(copyButton).toBeDisabled();
    expect(textbox).not.toBeDisabled();
  });

  it('should copy the raw value when the copy button is clicked and show a "toast" with a success message', async () => {
    await fireEvent.click(mountCopyField().copyButton);

    expect(writeText).toHaveBeenCalledExactlyOnceWith(baseProps.rawValue);
    expect(toast).toHaveBeenCalledExactlyOnceWith(successToast(baseProps.name));
  });

  it.each([
    [new Error("some error"), { text: "some error", title: "Error" }],
    [
      new DOMException("some error message", "NotAllowedError"),
      { text: "Clipboard access denied", title: "Not allowed" },
    ],
  ])(
    'should show an error "toast" if the copy to clipboard fails with %o',
    async (error, expected) => {
      writeText.mockRejectedValueOnce(error);

      await fireEvent.click(mountCopyField().copyButton);
      await vi.waitFor(() =>
        expect(toast).toHaveBeenCalledExactlyOnceWith({
          dismissable: false,
          ...expected,
          type: "error",
        }),
      );

      expect(writeText).toHaveBeenCalledExactlyOnceWith(baseProps.rawValue);
    },
  );

  it("should react to prop changes", async () => {
    const { copyButton, rerender, root, textbox } = mountCopyField();

    expect(copyButton).toHaveAttribute("data-tooltip-id", "main-tooltip");

    await rerender({
      className: "baz",
      displayValue: "5,678,900",
      name: "New data",
      rawValue: "5678900",
      tooltipId: "new-tooltip-id",
    });

    expect(root).toHaveClass("baz");
    expect(textbox).toHaveValue("5,678,900");
    expect(copyButton).toHaveAttribute("data-tooltip-id", "new-tooltip-id");

    await fireEvent.click(copyButton);

    expect(writeText).toHaveBeenCalledExactlyOnceWith("5678900");
    expect(toast).toHaveBeenCalledExactlyOnceWith(successToast("New data"));

    await rerender({ disabled: true });

    expect(copyButton).toBeDisabled();
  });
});
