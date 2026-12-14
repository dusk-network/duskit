import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Checkbox } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/getUniqueId.js", () => ({
  getUniqueId: () => "dusk-checkbox-some-generated-id",
}));

describe("Checkbox", () => {
  const baseProps = { id: "test", name: "test" };

  it("renders the Checkbox component", () => {
    expect(mount(Checkbox, baseProps).root).toMatchSnapshot();
  });

  it("should generate an id if it's not received by props", () => {
    expect(mount(Checkbox, { name: "test" }).root).toHaveAttribute(
      "id",
      "dusk-checkbox-some-generated-id",
    );
  });

  itForwardsAttributes(Checkbox, baseProps, "dusk-checkbox");

  it.each([
    { checked: true, disabled: false },
    { checked: false, disabled: true },
    { checked: true, disabled: true },
  ])("should render the Checkbox with %o", (state) => {
    const root = mount(Checkbox, { ...baseProps, ...state })
      .root as HTMLInputElement;

    expect(root.checked).toBe(state.checked);
    expect(root.disabled).toBe(state.disabled);
  });

  it("renders the Checkbox component and can transition to a checked state on click", async () => {
    const { root } = mount(Checkbox, baseProps);

    expect(root).not.toBeChecked();

    await fireEvent.click(root);

    expect(root).toBeChecked();
  });

  it("should forward the `onchange` handler to the underlying element", async () => {
    const onchange = vi.fn();
    const { root } = mount(Checkbox, { ...baseProps, onchange });

    await fireEvent.change(root);

    expect(onchange).toHaveBeenCalledTimes(1);
  });

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(Checkbox, baseProps);

    await rerender({
      checked: true,
      className: "baz",
      disabled: true,
      id: "some-custom-id",
      name: "some-new-name",
      tabindex: 2,
    });

    expect(root).toBeChecked();
    expect(root).toHaveClass("baz");
    expect(root).toBeDisabled();
    expect(root).toHaveAttribute("id", "some-custom-id");
    expect(root).toHaveAttribute("name", "some-new-name");
    expect(root).toHaveAttribute("tabindex", "2");
  });
});
