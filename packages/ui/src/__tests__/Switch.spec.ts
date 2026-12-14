import { readFileSync } from "node:fs";

import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Switch } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Switch", () => {
  it("should preserve its footprint along either flex axis", () => {
    const { root } = mount(Switch);
    const styleElement = document.createElement("style");

    styleElement.textContent = readFileSync("src/switch/Switch.css", "utf8");
    document.head.append(styleElement);

    expect(getComputedStyle(root).flexShrink).toBe("0");

    styleElement.remove();
  });

  it('should render the "Switch" component with a default tab index of `0`', async () => {
    const { rerender, root } = mount(Switch);

    expect(root).toMatchSnapshot();
    expect(root).toHaveAttribute("aria-checked", "false");
    expect(root).not.toHaveClass("dusk-switch--checked");

    await rerender({ checked: true });

    expect(root).toHaveAttribute("aria-checked", "true");
    expect(root).toHaveClass("dusk-switch--checked");
  });

  it("should use the received tab index", () => {
    expect(mount(Switch, { tabindex: 5 }).root).toHaveAttribute(
      "tabindex",
      "5",
    );
  });

  it("should render the component in a disabled status with a tabindex of `-1`", async () => {
    const { rerender, root } = mount(Switch, { disabled: true, tabindex: 5 });

    expect(root).toHaveAttribute("aria-checked", "false");
    expect(root).toHaveAttribute("aria-disabled", "true");
    expect(root).toHaveAttribute("tabindex", "-1");
    expect(root.className).toBe("dusk-switch dusk-switch--disabled");

    await rerender({ checked: true });

    expect(root).toHaveAttribute("aria-checked", "true");
    expect(root).toHaveAttribute("aria-disabled", "true");
    expect(root).toHaveAttribute("tabindex", "-1");
    expect(root.className).toBe(
      "dusk-switch dusk-switch--checked dusk-switch--disabled",
    );
  });

  itForwardsAttributes(Switch, {}, "dusk-switch");

  /**
   * For `event.preventDefault` testing see
   * https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/dispatchEvent#return_value
   * as `fireEvent.<something>` returns a promise holding the return
   * value of `dispatchEvent`.
   */
  describe("Event handlers", () => {
    const pressKey = (element: HTMLElement, key: string) =>
      fireEvent.keyDown(element, { key });

    it.each([
      ["is clicked", (element: HTMLElement) => fireEvent.click(element)],
      [
        "receives a space key press",
        async (element: HTMLElement) =>
          expect(await pressKey(element, " ")).toBe(false),
      ],
    ])(
      "should call `onchange` with the new state when the switch %s",
      async (_, toggle) => {
        const onchange = vi.fn();
        const { root } = mount(Switch, { onchange });

        await toggle(root);
        await toggle(root);

        expect(onchange.mock.calls).toStrictEqual([[true], [false]]);
      },
    );

    it("should not call `onchange` if the user presses another key", async () => {
      const onchange = vi.fn();
      const { root } = mount(Switch, { onchange });

      await expect(pressKey(root, "Enter")).resolves.toBe(true);
      await expect(pressKey(root, "a")).resolves.toBe(true);

      expect(onchange).not.toHaveBeenCalled();
    });

    it("should not call `onchange` if the switch is disabled", async () => {
      const onchange = vi.fn();
      const { root } = mount(Switch, { disabled: true, onchange });

      await fireEvent.click(root);
      await expect(pressKey(root, " ")).resolves.toBe(true);

      expect(onchange).not.toHaveBeenCalled();
      expect(root).toHaveAttribute("aria-checked", "false");
    });
  });
});
