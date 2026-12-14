import { describe, expect, it } from "vitest";

import { Card } from "../index.js";
import { textSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Card", () => {
  const children = textSnippet("Body Content");
  const sections = ["header", "body", "footer"].map(
    (name) => `.dusk-card__${name}`,
  );

  /** Whether the header, the body and the footer are rendered. */
  const getRenderedSections = (root: HTMLElement) =>
    sections.map((selector) => root.querySelector(selector) !== null);

  it("should render the `Card` component in a `div` with the surface variant by default", () => {
    const { root } = mount(Card, { children });

    expect(root.nodeName).toBe("DIV");
    expect(root).toHaveClass("dusk-card", "dusk-card--variant--surface");
    expect(root).not.toHaveClass("dusk-card--variant--layer");
    expect(getRenderedSections(root)).toStrictEqual([false, true, false]);
  });

  it("should allow the user to pick the rendered element via the `as` property", () => {
    expect(mount(Card, { as: "article", children }).root.nodeName).toBe(
      "ARTICLE",
    );
  });

  itForwardsAttributes(Card, {}, "dusk-card", "dusk-card--variant--surface");

  it("should apply the correct modifier class when the `variant` property is set to `layer`", () => {
    const { root } = mount(Card, { children, variant: "layer" });

    expect(root).toHaveClass("dusk-card--variant--layer");
    expect(root).not.toHaveClass("dusk-card--variant--surface");
  });

  it("should not render any section if no snippets are provided", () => {
    expect(getRenderedSections(mount(Card).root)).toStrictEqual([
      false,
      false,
      false,
    ]);
  });

  it("should render all sections when the header, children and footer snippets are provided", () => {
    const { root } = mount(Card, {
      children,
      footer: textSnippet("Footer Content"),
      header: textSnippet("Header Content"),
    });

    expect(root).toMatchSnapshot();
    expect(getRenderedSections(root)).toStrictEqual([true, true, true]);
  });
});
