import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Anchor } from "../index.js";
import { textSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Anchor", () => {
  const baseProps = { href: "https://example.com" };

  it("should render the Anchor component", () => {
    const { root } = mount(Anchor, {
      ...baseProps,
      children: textSnippet("some text"),
    });

    expect(root).toMatchSnapshot();
  });

  it("should forward the `onclick` handler", async () => {
    const onclick = vi.fn((evt) => evt.preventDefault());
    const { root } = mount(Anchor, { ...baseProps, onclick });

    await fireEvent.click(root);

    expect(onclick).toHaveBeenCalledTimes(1);
  });

  itForwardsAttributes(Anchor, baseProps, "dusk-anchor");

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(Anchor, baseProps);

    await rerender({ className: "baz", href: `${baseProps.href}/some-path` });

    expect(root).toHaveClass("baz");
    expect(root).toHaveAttribute("href", "https://example.com/some-path");
  });
});
