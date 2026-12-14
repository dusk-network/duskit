import { cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { observeResize } from "../__shared__/observeResize.js";
import { MiddleEllipsis } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/observeResize.js", () => ({ observeResize: vi.fn() }));

describe("MiddleEllipsis", () => {
  const longText = "This is a very, very long string";
  const unobserve = vi.fn();
  let resizeCallback: Parameters<typeof observeResize>[1];

  vi.mocked(observeResize).mockImplementation((_, callback) => {
    resizeCallback = callback;

    return unobserve;
  });

  // A fixed predictable width of 10px per char
  const measureText = vi.fn((text: string) => ({ width: text.length * 10 }));
  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue({ font: "", letterSpacing: "", measureText } as any);

  async function resizeTo(width: number) {
    resizeCallback({
      contentRect: DOMRect.fromRect({ width }),
    } as ResizeObserverEntry);
    await tick();
  }

  afterEach(() => {
    // Unmounting must not be counted as a call of the next test
    cleanup();
    vi.clearAllMocks();
  });

  it("should render the full text in a `pre` element when there is enough space", async () => {
    const { root, unmount } = mount(MiddleEllipsis, { text: "Short text" });

    await resizeTo(200);

    expect(root).toMatchSnapshot();
    expect(root.nodeName).toBe("PRE");
    expect(root.textContent).toBe("Short text");

    unmount();

    expect(unobserve).toHaveBeenCalledTimes(1);
  });

  it("should render the element specified by the `as` prop", () => {
    expect(mount(MiddleEllipsis, { as: "p", text: "" }).root.nodeName).toBe(
      "P",
    );
  });

  itForwardsAttributes(
    MiddleEllipsis,
    { text: "some text" },
    "dusk-middle-ellipsis",
  );

  it.each([
    ["inline", "error"],
    ["inline-block", "warn"],
    ["inline-grid", "warn"],
    ["block", undefined],
  ] as const)(
    "should check the element's `%s` display, logging with `console.%s`",
    (display, method) => {
      const spies = {
        error: vi.spyOn(console, "error").mockImplementation(() => {}),
        warn: vi.spyOn(console, "warn").mockImplementation(() => {}),
      };
      const computedStyleSpy = vi
        .spyOn(window, "getComputedStyle")
        .mockReturnValue({ display } as CSSStyleDeclaration);

      mount(MiddleEllipsis, { as: "span", text: "Text" });

      for (const [name, spy] of Object.entries(spies)) {
        if (name === method) {
          expect(spy).toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining(`"span") has "display: ${display}"`),
          );
        } else {
          expect(spy).not.toHaveBeenCalled();
        }

        spy.mockRestore();
      }

      computedStyleSpy.mockRestore();
    },
  );

  it("should defer calculation until the first actual measurement from the observer", async () => {
    const { root } = mount(MiddleEllipsis, { text: longText });

    expect(measureText).not.toHaveBeenCalled();
    expect(root.textContent).toBe(longText);

    // At 10px per character, 150px accommodate 15 characters, ellipsis included
    await resizeTo(150);

    expect(measureText).toHaveBeenCalled();
    expect(root.textContent).toBe("This is… string");
  });

  it("should update the truncation when the element is resized", async () => {
    const { root } = mount(MiddleEllipsis, { text: longText });

    for (const [width, expected] of [
      [200, "This is a…ong string"],
      [2000, longText],
      [100, "This…tring"],
      // Not enough space: only the ellipsis is visible
      [10, "…"],
    ] as const) {
      await resizeTo(width);

      expect(root.textContent).toBe(expected);
    }
  });

  it("should fallback gracefully if context.letterSpacing is not supported by the browser", async () => {
    getContext.mockReturnValueOnce({ font: "", measureText } as any);

    const { root } = mount(MiddleEllipsis, { text: longText });

    await resizeTo(200);

    expect(root.textContent).toBe("This is a…ong string");
  });

  it("should keep the full text if the canvas context isn't available", async () => {
    getContext.mockReturnValueOnce(null);

    const { root } = mount(MiddleEllipsis, { text: longText });

    await resizeTo(200);

    expect(root.textContent).toBe(longText);
  });

  it("should react from a text change and apply truncation when necessary", async () => {
    const { rerender, root } = mount(MiddleEllipsis, { text: "short" });

    await resizeTo(200);

    expect(root.textContent).toBe("short");

    await rerender({ text: "this is now a long text to display" });

    expect(root.textContent).toBe("this is n…to display");

    await rerender({ text: "short again" });

    expect(root.textContent).toBe("short again");
  });

  it("should react to other prop changes", async () => {
    const { component, rerender } = mount(MiddleEllipsis, { text: "" });

    await rerender({ as: "li", className: "baz" });

    expect(component.getRootElement().nodeName).toBe("LI");
    expect(component.getRootElement()).toHaveClass("baz");
  });
});
