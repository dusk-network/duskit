import { describe, expect, it, vi } from "vitest";

import { Suspense } from "../index.js";
import { rejectAfter, resolveAfter } from "../promise/index.js";
import { textSnippet } from "../test-helpers/index.js";

import {
  itForwardsAttributes,
  mount,
  reactiveSnippet,
} from "./helpers.svelte.js";

vi.useFakeTimers();

describe("Suspense", () => {
  const delay = 1000;
  const baseProps = { waitFor: resolveAfter(delay, "some result") };

  async function mountFailure(props = {}) {
    const result = mount(Suspense, {
      ...props,
      waitFor: rejectAfter(delay, new Error("some error")),
    });

    await vi.advanceTimersByTimeAsync(delay);

    return result;
  }

  it("should be able to render the `Suspense` component in a pending state, using a `div` and the medium gap by default", () => {
    const { root } = mount(Suspense, baseProps);

    expect(root.nodeName).toBe("DIV");
    expect(root).toHaveClass("dusk-suspense", "dusk-suspense--gap--medium");
    expect(root.querySelector(".dusk-throbber")).not.toBeNull();
    expect(root.querySelector(".dusk-suspense__error")).toBeNull();
  });

  it("should allow to specify the preferred tag for the rendered element", () => {
    expect(mount(Suspense, { ...baseProps, as: "section" }).root.nodeName).toBe(
      "SECTION",
    );
  });

  itForwardsAttributes(
    Suspense,
    baseProps,
    "dusk-suspense",
    "dusk-suspense--gap--medium",
  );

  it.each(["large", "medium", "small"])(
    'should render the component applying the desired "%s" gap',
    (gap) => {
      expect(mount(Suspense, { ...baseProps, gap }).root).toHaveClass(
        `dusk-suspense--gap--${gap}`,
      );
    },
  );

  it("should accept a custom message or custom content for the pending state", async () => {
    const { rerender, root } = mount(Suspense, {
      ...baseProps,
      pendingMessage: "Operation pending",
    });

    expect(
      root.querySelector(".dusk-suspense__pending-message"),
    ).toHaveTextContent("Operation pending");

    await rerender({ pendingContent: textSnippet("custom pending") });

    expect(root.textContent).toBe("custom pending");
    expect(root.querySelector(".dusk-throbber")).toBeNull();
  });

  it("should be able to render the `Suspense` in a successful state, passing the result to its content", async () => {
    const { rerender, root } = mount(Suspense, baseProps);

    await vi.advanceTimersByTimeAsync(delay);

    expect(root.textContent).toBe("");

    await rerender({
      successContent: reactiveSnippet((result) => `got ${result}`),
    });

    expect(root.textContent).toBe("got some result");
  });

  it('should be able to render the `Suspense` in a failure state with the "alert" variant as a default', async () => {
    const { root } = await mountFailure();
    const alert = root.querySelector(".dusk-error-alert.dusk-suspense__error");

    expect(root).toMatchSnapshot();
    expect(alert).toHaveClass("dusk-error-alert--gap--medium");
    expect(alert?.querySelector("summary")).toHaveTextContent("Error");
  });

  it.each([
    ["banner", ".dusk-banner--variant--error > .dusk-banner__content > "],
    ["details", ":scope > "],
  ])(
    'should be able to render the `Suspense` in a failure state with the "%s" error variant',
    async (errorVariant, parent) => {
      const { root } = await mountFailure({ errorVariant });
      const details = root.querySelector(
        `${parent}.dusk-error-details.dusk-suspense__error`,
      );

      expect(root.querySelector(".dusk-error-alert")).toBeNull();
      expect(details?.querySelector("summary")).toHaveTextContent("Error");
      expect(details?.querySelector("pre")).toHaveTextContent("some error");
    },
  );

  it("should accept a custom message for the failure state, falling back to the default one", async () => {
    const { rerender, root } = await mountFailure({
      errorMessage: "Operation failed",
    });
    const summary = root.querySelector("summary");

    expect(summary).toHaveTextContent("Operation failed");

    // Untyped callers may pass `null`
    await rerender({ errorMessage: null });

    expect(summary).toHaveTextContent("Error");
  });

  it("should accept extra content and actions for the failure state, or custom content replacing the default one", async () => {
    const { rerender, root } = await mountFailure({
      errorActions: textSnippet("actions"),
      errorExtraContent: reactiveSnippet(
        (error: Error) => `[${error.message}]`,
      ),
    });

    expect(root.querySelector(".dusk-suspense__error")).not.toBeNull();
    expect(root.textContent).toMatch(/\[some error\]\s*actions$/);

    await rerender({
      errorContent: reactiveSnippet(
        (error: Error) => `custom ${error.message}`,
      ),
    });

    expect(root.querySelector(".dusk-suspense__error")).toBeNull();
    expect(root.textContent?.trim()).toBe("custom some error actions");
  });
});
