import { describe, expect, it } from "vitest";

import { Badge } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Badge", () => {
  const baseProps = { text: "Badge" };

  it('should render the Badge component using the "neutral" variant as a default', () => {
    const { root } = mount(Badge, baseProps);

    expect(root).toMatchSnapshot();
  });

  it("should be able to render the component without text", () => {
    expect(mount(Badge).root).toHaveTextContent("");
  });

  it.each(["error", "info", "neutral", "success", "warning"])(
    'should be able to render the component using the "%s" variant',
    (variant) => {
      const { root } = mount(Badge, { ...baseProps, variant });

      expect(root).toHaveClass(`dusk-badge--variant--${variant}`);
    },
  );

  itForwardsAttributes(
    Badge,
    baseProps,
    "dusk-badge",
    "dusk-badge--variant--neutral",
  );

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(Badge, baseProps);

    await rerender({
      className: "baz",
      text: "modified text",
      variant: "error",
    });

    expect(root).toHaveClass("dusk-badge--variant--error", "baz");
    expect(root).toHaveTextContent("modified text");
  });
});
