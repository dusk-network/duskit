import { describe, expect, it } from "vitest";

import { Throbber } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Throbber", () => {
  it("should render the Throbber component", () => {
    expect(mount(Throbber).root).toMatchSnapshot();
  });

  itForwardsAttributes(Throbber, {}, "dusk-throbber");

  it("should accept a custom duration and size", () => {
    const { root } = mount(Throbber, { duration: 500, size: 16 });

    expect(root).toHaveAttribute("height", "16px");
    expect(root).toHaveAttribute("width", "16px");
    expect(root.querySelector("animateTransform")).toHaveAttribute(
      "dur",
      "500ms",
    );
  });
});
