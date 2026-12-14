import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { AnchorButton } from "../index.js";

import { itRendersIconAndText, mount } from "./helpers.svelte.js";

describe("AnchorButton", () => {
  const baseProps = { href: "/some-url", text: "some text" };

  /** `getRootElement` gives the underlying `Anchor` component. */
  function mountAnchorButton(props = {}) {
    const result = mount(AnchorButton, { ...baseProps, ...props });

    return { ...result, element: (result.root as any).getRootElement() };
  }

  it("should render the `AnchorButton` component", () => {
    expect(mountAnchorButton().element).toMatchSnapshot();
  });

  it("should expose disabled semantics and preserve its state class", () => {
    const { element } = mountAnchorButton({ disabled: true, tabindex: 2 });

    expect(element).toHaveAttribute("aria-disabled", "true");
    expect(element).toHaveClass("dusk-anchor-button--disabled");
    expect(element).toHaveAttribute("tabindex", "-1");
  });

  it("should pass additional class names and attributes to the rendered element", () => {
    const { element } = mountAnchorButton({
      className: "foo bar",
      id: "some-id",
      tabindex: 2,
    });

    expect(element).toHaveClass(
      "dusk-anchor",
      "dusk-anchor-button",
      "dusk-anchor-button--variant--primary",
      "dusk-anchor-button--size--default",
      "foo",
      "bar",
    );
    expect(element).toHaveAttribute("id", "some-id");
    expect(element).toHaveAttribute("tabindex", "2");
  });

  itRendersIconAndText(
    AnchorButton,
    baseProps,
    "dusk-anchor-button",
    (anchor) => anchor.getRootElement(),
  );

  it("should forward the `onclick` handler to the underlying element", async () => {
    const onclick = vi.fn((evt) => evt.preventDefault());
    const { element } = mountAnchorButton({ onclick });

    await fireEvent.click(element);

    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("should react to property changes", async () => {
    const { element, rerender } = mountAnchorButton();

    await rerender({
      disabled: true,
      href: "#",
      size: "small",
      text: "some new text",
      variant: "secondary",
    });

    expect(element).toHaveClass(
      "dusk-anchor-button--variant--secondary",
      "dusk-anchor-button--size--small",
      "dusk-anchor-button--disabled",
    );
    expect(element).toHaveAttribute("aria-disabled", "true");
    expect(element).toHaveAttribute("href", "#");
    expect(element).toHaveAttribute("tabindex", "-1");
  });
});
