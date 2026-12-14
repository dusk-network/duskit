import { fireEvent, render } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Button } from "../index.js";

import {
  itForwardsAttributes,
  itRendersIconAndText,
  mount,
} from "./helpers.svelte.js";

describe("Button", () => {
  const baseProps = { text: "some text" };

  it('should render the Button component using the type "button" as a default', () => {
    expect(mount(Button, baseProps).root).toMatchSnapshot();
  });

  it.each(["button", "reset", "submit", "toggle"])(
    'should render a button with type "%s"',
    (type) => {
      const { root } = mount(Button, { ...baseProps, type });
      const isToggle = type === "toggle";

      expect(root).toHaveClass(`dusk-button--type--${type}`);
      expect(root.getAttribute("type")).toBe(isToggle ? "button" : type);
      expect(root.getAttribute("aria-pressed")).toBe(isToggle ? "false" : null);
    },
  );

  it("should reflect a toggle button's pressed state through aria-pressed", async () => {
    const { rerender, root } = mount(Button, { ...baseProps, type: "toggle" });

    expect(root).not.toHaveClass("dusk-button--pressed");
    expect(root).toHaveAttribute("aria-pressed", "false");

    await rerender({ pressed: true });

    expect(root).toHaveClass("dusk-button--pressed");
    expect(root).toHaveAttribute("aria-pressed", "true");

    await rerender({ type: "button" });

    expect(root).not.toHaveClass("dusk-button--pressed");
    expect(root).not.toHaveAttribute("aria-pressed");
  });

  itForwardsAttributes(
    Button,
    baseProps,
    "dusk-button",
    "dusk-button--type--button",
    "dusk-button--variant--primary",
    "dusk-button--size--default",
  );

  it("should accept and forward a dynamic style attribute", async () => {
    const { rerender, root } = mount(Button, { style: "opacity: 0.5" });

    expect(root).toHaveStyle({ opacity: "0.5" });

    await rerender({ style: "opacity: 1" });

    expect(root).toHaveStyle({ opacity: "1" });
  });

  itRendersIconAndText(Button, baseProps, "dusk-button");

  it("should forward the `onclick`, `onmousedown` and `onmouseup` handlers to the underlying element", async () => {
    const handlers = {
      onclick: vi.fn(),
      onmousedown: vi.fn(),
      onmouseup: vi.fn(),
    };
    const { root } = mount(Button, { ...baseProps, ...handlers });

    await fireEvent.click(root);
    await fireEvent.mouseDown(root);
    await fireEvent.mouseUp(root);

    expect(handlers.onclick).toHaveBeenCalledTimes(1);
    expect(handlers.onmousedown).toHaveBeenCalledTimes(1);
    expect(handlers.onmouseup).toHaveBeenCalledTimes(1);
  });

  it("should ignore clicks, and the submits they start, until `confirmDelay` has passed since mounting", async () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    const form = document.body.appendChild(document.createElement("form"));
    const onclick = vi.fn();
    const onsubmit = vi.fn((event) => event.preventDefault());

    form.addEventListener("submit", onsubmit);

    const { component } = render(Button, {
      props: { ...baseProps, confirmDelay: 500, onclick, type: "submit" },
      target: form,
    });
    const element = component.getRootElement();

    now.mockReturnValue(1499);
    await fireEvent.click(element);

    expect(onclick).not.toHaveBeenCalled();
    expect(onsubmit).not.toHaveBeenCalled();

    now.mockReturnValue(1500);
    await fireEvent.click(element);

    expect(onclick).toHaveBeenCalledTimes(1);
    expect(onsubmit).toHaveBeenCalledTimes(1);

    now.mockRestore();
    form.remove();
  });

  it("should react to property changes", async () => {
    const { rerender, root } = mount(Button, { ...baseProps, type: "submit" });

    await rerender({
      disabled: true,
      size: "small",
      text: "some new text",
      type: "toggle",
      variant: "secondary",
    });

    expect(root).toHaveClass(
      "dusk-button--variant--secondary",
      "dusk-button--size--small",
    );
    expect(root).toBeDisabled();
    expect(root).toHaveAttribute("type", "button");
    expect(root).toHaveTextContent("some new text");
  });
});
