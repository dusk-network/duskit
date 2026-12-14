import { mdiAbTesting } from "@mdi/js";
import { describe, expect, it } from "vitest";

import { Icon } from "../index.js";
import { htmlSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Icon", () => {
  const baseProps = { path: "M3,3H21V21H3V3M5,5V19H19V5H5Z" };

  it("should render the Icon component", () => {
    const { root } = mount(Icon, baseProps);

    expect(root).toMatchSnapshot();
    expect(root.nodeName).toBe("svg");
    expect(root.querySelector("path")).toHaveAttribute("d", baseProps.path);
  });

  it("should accept a custom role for the SVG component", () => {
    const { root } = mount(Icon, { ...baseProps, role: "presentation" });

    expect(root).toHaveRole("presentation");
  });

  it('should render the icon inside a `g` element when the `as` prop is "g"', () => {
    const { root } = mount(Icon, { ...baseProps, as: "g" });

    expect(root).toMatchSnapshot();
    expect(root.nodeName).toBe("g");
  });

  it.each(["default", "large", "small"])(
    'should render the `Icon` of the "%s" size',
    (size) => {
      const { root } = mount(Icon, { ...baseProps, size });

      expect(root).toHaveClass("dusk-icon", `dusk-icon--size--${size}`);
    },
  );

  itForwardsAttributes(Icon, baseProps, "dusk-icon");

  it.each(["svg", "g"])(
    'should be able to render its children when the `as` prop is `"%s"`',
    (as) => {
      const children = htmlSnippet(`<circle data-testid="circle" r="5" />`);
      const { getByTestId, root } = mount(Icon, { ...baseProps, as, children });

      expect(root.nodeName).toBe(as);
      expect(root).toContainElement(getByTestId("circle"));
    },
  );

  it("should react to prop changes", async () => {
    const { component, rerender, root } = mount(Icon, baseProps);

    expect(root).toHaveRole("graphics-symbol");

    await rerender({ role: "img" });

    expect(root).toHaveAttribute("role", "img");

    await rerender({
      as: "g",
      className: "baz",
      path: mdiAbTesting,
      size: "small",
    });

    const icon = component.getRootElement();

    expect(icon.nodeName).toBe("g");
    expect(icon).toHaveClass("dusk-icon--size--small", "baz");
    expect(icon).not.toHaveAttribute("role");
    expect(icon.querySelector("path")).toHaveAttribute("d", mdiAbTesting);
  });
});
