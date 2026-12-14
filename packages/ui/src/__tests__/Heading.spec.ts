import { describe, expect, it } from "vitest";

import { Heading } from "../index.js";
import { textSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Heading", () => {
  const baseProps = {
    as: "h2",
    children: textSnippet("some text"),
    prominence: "standard",
  };
  const getDecorations = (root: HTMLElement) =>
    root.querySelectorAll(".dusk-heading__decoration");

  it("should render the `Heading` component with default optional properties", () => {
    const { root } = mount(Heading, baseProps);

    expect(root.nodeName).toBe("H2");
    expect(root.className).toBe(
      "dusk-heading dusk-heading--prominence--standard dusk-heading--variant--plain",
    );
    expect(getDecorations(root)).toHaveLength(0);
  });

  it("should allow the user to pick the rendered element via the `as` property", () => {
    expect(mount(Heading, { ...baseProps, as: "span" }).root.nodeName).toBe(
      "SPAN",
    );
  });

  itForwardsAttributes(Heading, baseProps, "dusk-heading");

  it("should apply the typography and alignment modifiers", () => {
    const { root } = mount(Heading, {
      ...baseProps,
      mono: true,
      textAlign: "center",
      uppercase: true,
    });

    expect(root).toHaveClass(
      "dusk-heading--mono",
      "dusk-heading--uppercase",
      "dusk-heading--align--center",
    );
  });

  it("should render decorations around the content, without whitespace, when a bracketed variant is selected", () => {
    const { root } = mount(Heading, {
      ...baseProps,
      variant: "bracketed-primary",
    });
    const [opening, closing] = getDecorations(root);

    expect(root).toHaveClass("dusk-heading--variant--bracketed-primary");
    expect(getDecorations(root)).toHaveLength(2);
    expect(opening).toHaveAttribute("aria-hidden", "true");
    expect(closing).toHaveAttribute("aria-hidden", "true");
    // Whitespace text nodes would detach the brackets from the content
    expect(root.textContent).toBe("[some text]");
  });

  it("should react to property changes", async () => {
    const { rerender, root } = mount(Heading, baseProps);

    await rerender({ prominence: "hero", variant: "bracketed-neutral" });

    expect(root).toHaveClass(
      "dusk-heading--prominence--hero",
      "dusk-heading--variant--bracketed-neutral",
    );
    expect(getDecorations(root)).toHaveLength(2);
  });
});
