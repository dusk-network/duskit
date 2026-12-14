import { mdiAlertOutline, mdiCloseThick } from "@mdi/js";
import { describe, expect, it } from "vitest";

import { ErrorAlert } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("ErrorAlert", () => {
  const baseProps = {
    error: new Error("some error message"),
    summary: "Some error summary",
  };
  const detailsSummary = ".dusk-error-details__summary";

  it("should render the `ErrorAlert` component with the default icon and no description", () => {
    const { root } = mount(ErrorAlert, baseProps);

    expect(root.querySelector("path")).toHaveAttribute("d", mdiCloseThick);
    expect(root.querySelector(".dusk-error-alert__text")).toBeNull();
    expect(root.querySelector(detailsSummary)).toHaveTextContent(
      baseProps.summary,
    );
  });

  itForwardsAttributes(
    ErrorAlert,
    baseProps,
    "dusk-error-alert",
    "dusk-error-alert--gap--medium",
  );

  it.each(["large", "medium", "small"])(
    'should render the component applying the desired "%s" gap',
    (gap) => {
      const { root } = mount(ErrorAlert, { ...baseProps, gap });

      expect(root).toHaveClass(`dusk-error-alert--gap--${gap}`);
    },
  );

  it("should react to prop changes", async () => {
    const { rerender, root } = mount(ErrorAlert, baseProps);

    await rerender({
      className: "baz",
      error: new Error("some new error"),
      gap: "small",
      summary: "new error summary",
    });

    expect(root).toHaveClass("baz", "dusk-error-alert--gap--small");
    expect(root.querySelector(detailsSummary)).toHaveTextContent(
      "new error summary",
    );
    expect(root.querySelector(".dusk-error-details__error")).toHaveTextContent(
      "some new error",
    );
  });

  it("should render a custom icon and fall back to the default one", async () => {
    const { rerender, root } = mount(ErrorAlert, {
      ...baseProps,
      icon: mdiAlertOutline,
    });
    const path = root.querySelector("path");

    expect(path).toHaveAttribute("d", mdiAlertOutline);

    await rerender({ icon: undefined });

    expect(path).toHaveAttribute("d", mdiCloseThick);

    await rerender({ icon: mdiAlertOutline });
    // Untyped callers may pass `null`
    await rerender({ icon: null });

    expect(path).toHaveAttribute("d", mdiCloseThick);
  });

  it("should render the summary and description, moving the error under Details", () => {
    const { root } = mount(ErrorAlert, {
      ...baseProps,
      description: "The node rejected the transaction.",
      error: new Error("refused ‮0001‬"),
    });

    expect(root).toMatchSnapshot();
    expect(
      root.querySelector(
        ".dusk-error-alert__text > b.dusk-error-alert__summary",
      ),
    ).toHaveTextContent(baseProps.summary);
    expect(
      root.querySelector(
        ".dusk-error-alert__text > p.dusk-error-alert__description",
      ),
    ).toHaveTextContent("The node rejected the transaction.");
    expect(
      root.querySelector(`.dusk-error-alert__error-details ${detailsSummary}`),
    ).toHaveTextContent("Details");
    expect(
      root.querySelector(".dusk-error-details__error")?.textContent?.trim(),
    ).toBe("refused \\u202e0001\\u202c");
  });

  it("should switch between the default and description layouts", async () => {
    const { rerender, root } = mount(ErrorAlert, baseProps);

    await rerender({ description: "Some description" });

    expect(root.querySelector(".dusk-error-alert__text")).not.toBeNull();
    expect(root.querySelector(detailsSummary)).toHaveTextContent("Details");

    await rerender({ description: "" });

    expect(root.querySelector(".dusk-error-alert__text")).toBeNull();
    expect(root.querySelector(detailsSummary)).toHaveTextContent(
      baseProps.summary,
    );
  });
});
