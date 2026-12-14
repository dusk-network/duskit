import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Agreement } from "../index.js";
import { getAsHTMLElement } from "../test-helpers/index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/getUniqueId.js", () => ({
  getUniqueId: () => "dusk-checkbox-some-generated-id",
}));

describe("Agreement", () => {
  const baseProps = { label: "I agree", name: "test" };

  function mountAgreement(props = {}) {
    const result = mount(Agreement, { ...baseProps, ...props });

    return {
      ...result,
      checkbox: getAsHTMLElement(result.root, ".dusk-agreement__checkbox"),
      label: getAsHTMLElement(result.root, ".dusk-agreement__label"),
    };
  }

  it("should render the `Agreement` component", () => {
    const { checkbox, label, root } = mountAgreement();

    expect(root).toMatchSnapshot();
    expect(checkbox).toHaveAttribute("id", "dusk-checkbox-some-generated-id");
    expect(label).toHaveAttribute("for", "dusk-checkbox-some-generated-id");
  });

  it("should allow to set a custom id for the control", () => {
    const { checkbox, label } = mountAgreement({ controlId: "custom-id" });

    expect(checkbox).toHaveAttribute("id", "custom-id");
    expect(label).toHaveAttribute("for", "custom-id");
  });

  itForwardsAttributes(Agreement, baseProps, "dusk-agreement");

  it("should react to prop changes", async () => {
    const { checkbox, label, rerender, root } = mountAgreement({
      controlId: "custom-id",
    });

    await rerender({
      checked: true,
      className: "baz",
      controlId: "new-custom-id",
      disabled: true,
      label: "new label",
      name: "new name",
    });

    expect(root).toHaveClass("dusk-agreement", "baz");
    expect(checkbox).toHaveAttribute("id", "new-custom-id");
    expect(checkbox).toHaveAttribute("name", "new name");
    expect(checkbox).toBeChecked();
    expect(checkbox).toBeDisabled();
    expect(label).toHaveAttribute("for", "new-custom-id");
    expect(label).toHaveTextContent("new label");
  });

  it("should forward the `onchange` handler to the underlying element", async () => {
    const onchange = vi.fn();
    const { checkbox } = mountAgreement({ onchange });

    await fireEvent.change(checkbox);

    expect(onchange).toHaveBeenCalledTimes(1);
  });
});
