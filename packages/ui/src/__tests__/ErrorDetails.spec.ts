import { describe, expect, it } from "vitest";

import { ErrorDetails } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("ErrorDetails", () => {
  const baseProps = {
    error: new Error("Some error messaage"),
    summary: "Some error summary",
  };

  it("should render the `ErrorDetails` component", () => {
    expect(mount(ErrorDetails, baseProps).root).toMatchSnapshot();
  });

  itForwardsAttributes(ErrorDetails, baseProps, "dusk-error-details");

  it("should render nothing if the error is `null`", () => {
    const { container, root } = mount(ErrorDetails, {
      ...baseProps,
      error: null,
    });

    expect(root).toBeNull();
    expect(container.firstElementChild).toBeNull();
  });

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(ErrorDetails, baseProps);

    await rerender({
      className: "baz",
      error: new Error("some new error"),
      summary: "new error summary",
    });

    expect(root).toHaveClass("baz");
    expect(
      root.querySelector(".dusk-error-details__summary"),
    ).toHaveTextContent("new error summary");
    expect(root.querySelector(".dusk-error-details__error")).toHaveTextContent(
      "some new error",
    );
  });

  // Untrusted errors may carry a non-string message
  it.each([
    ["bidi overrides", "refused ‮0001‬", "refused \\u202e0001\\u202c"],
    [
      "C0 controls and the line separator",
      "a\u0000b\u001bc d",
      "a\\u0000b\\u001bc\\u2028d",
    ],
    [
      "nothing in line breaks, normal text and emoji",
      "line 1\nline 2 \u{1f600} ❤️",
      "line 1\nline 2 \u{1f600} ❤️",
    ],
    ["nothing in a non-string message", 42, "42"],
    ["nothing in an undefined message", undefined, ""],
    ["nothing in a null message", null, ""],
  ])("should escape %s in the error message", (_, message, expected) => {
    const error = Object.assign(new Error(), { message });
    const { root } = mount(ErrorDetails, { ...baseProps, error });

    expect(
      root.querySelector(".dusk-error-details__error")?.textContent?.trim(),
    ).toBe(expected);
  });
});
