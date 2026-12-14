import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Textbox } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Textbox", () => {
  it('should render a Textbox of type "text" as a default', () => {
    const { root } = mount(Textbox);

    expect(root).toMatchSnapshot();
    expect(root).toHaveValue("");
  });

  it.each(["email", "hidden", "password", "search", "tel", "text", "url"])(
    'should render a Textbox component of the "%s" type',
    (type) => {
      const { root } = mount(Textbox, { type });

      expect(root.nodeName).toBe("INPUT");
      expect(root).toHaveAttribute("type", type);
      expect(root).toHaveClass("dusk-textbox", `dusk-textbox-${type}`);
    },
  );

  it("should render a numeric Textbox with a numeric value", async () => {
    const onValueChange = vi.fn();
    const { root } = mount(Textbox, {
      type: "number",
      get value() {
        return undefined;
      },
      set value(newValue) {
        onValueChange(newValue);
      },
    });

    expect(root).toHaveValue(0);

    await fireEvent.input(root, { target: { value: "42" } });

    expect(onValueChange).toHaveBeenCalledWith(42);
  });

  it("should render a `textarea` for the multiline type", async () => {
    const oninput = vi.fn();
    const { root } = mount(Textbox, { oninput, rows: 3, type: "multiline" });

    expect(root).toMatchSnapshot();

    await fireEvent.input(root, { target: { value: "line 1\nline 2" } });

    expect(root).toHaveValue("line 1\nline 2");
    expect(oninput).toHaveBeenCalledTimes(1);
  });

  itForwardsAttributes(Textbox, {}, "dusk-textbox", "dusk-textbox-text");

  it("should change value before forwarding the `input` event", async () => {
    const oninput = vi.fn((event) => event.currentTarget.value);
    const { root } = mount(Textbox, { oninput, value: "some textbox text" });

    expect(root).toHaveValue("some textbox text");

    await fireEvent.input(root, { target: { value: "new value" } });

    expect(root).toHaveValue("new value");
    expect(oninput).toHaveBeenCalledTimes(1);
    expect(oninput).toHaveReturnedWith("new value");
  });

  it("should expose a method to give focus to the rendered element", () => {
    const { component, root } = mount(Textbox);

    component.focus();

    expect(root).toHaveFocus();
  });

  it("should expose a method to select the element's text", () => {
    const { component, root } = mount(Textbox, { value: "some input text" });
    const input = root as HTMLInputElement;

    component.select();

    expect(
      input.value.substring(input.selectionStart!, input.selectionEnd!),
    ).toBe("some input text");
  });
});
