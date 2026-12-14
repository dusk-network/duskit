import {
  mdiAlertCircleOutline,
  mdiAlertDecagramOutline,
  mdiAlertOutline,
  mdiCheckDecagramOutline,
} from "@mdi/js";
import { describe, expect, it, vi } from "vitest";

import { Banner } from "../index.js";
import { getAsHTMLElement, textSnippet } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/getUniqueId.js", () => ({
  getUniqueId: () => "dusk-banner-title-mocked-id",
}));

describe("Banner", () => {
  const baseProps = {
    children: textSnippet("some text"),
    title: "Some banner title",
    variant: "info",
  };
  const variants = [
    ["error", "alert", mdiAlertDecagramOutline],
    ["info", "status", mdiAlertCircleOutline],
    ["success", "status", mdiCheckDecagramOutline],
    ["warning", "alert", mdiAlertOutline],
  ];

  it("should render the `Banner` component", () => {
    const { root } = mount(Banner, baseProps);

    expect(root).toMatchSnapshot();
    expect(root).toHaveAttribute(
      "aria-labelledby",
      "dusk-banner-title-mocked-id",
    );
    expect(getAsHTMLElement(root, ".dusk-banner__title")).toHaveAttribute(
      "id",
      "dusk-banner-title-mocked-id",
    );
  });

  it("should render a warning message if no children are provided", () => {
    const { root } = mount(Banner, { ...baseProps, children: undefined });

    expect(root.querySelector(".dusk-banner__content > p")).toHaveTextContent(
      "No banner content provided.",
    );
  });

  itForwardsAttributes(
    Banner,
    baseProps,
    "dusk-banner",
    "dusk-banner--variant--info",
  );

  it.each(variants)(
    'should render the "%s" variant with the "%s" role and its own icon',
    (variant, role, iconPath) => {
      const { root } = mount(Banner, { ...baseProps, variant });

      expect(root).toHaveClass(`dusk-banner--variant--${variant}`);
      expect(root).toHaveAttribute("role", role);
      expect(root.querySelector("path")).toHaveAttribute("d", iconPath);
    },
  );

  it.each(variants)(
    'should give priority to the received `role` prop over the default one of the "%s" variant',
    (variant) => {
      const { root } = mount(Banner, {
        ...baseProps,
        role: "alertdialog",
        variant,
      });

      expect(root).toHaveAttribute("role", "alertdialog");
    },
  );

  it("should remove the title node and apply a fallback class when the title is empty", async () => {
    const { rerender, root } = mount(Banner, baseProps);

    expect(root).not.toHaveClass("dusk-banner--no-title");

    await rerender({ title: "" });

    expect(root).toHaveClass("dusk-banner--no-title");
    expect(root).not.toHaveAttribute("aria-labelledby");
    expect(root.querySelector(".dusk-banner__title")).toBeNull();
  });

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(Banner, baseProps);

    await rerender({ className: "baz", title: "new title", variant: "error" });

    expect(root).toHaveClass("dusk-banner--variant--error", "baz");
    expect(getAsHTMLElement(root, ".dusk-banner__title")).toHaveTextContent(
      "new title",
    );
  });
});
