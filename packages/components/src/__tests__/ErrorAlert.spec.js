import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/svelte";

import { mdiAlertOutline, mdiCloseThick } from "@mdi/js";

import { ErrorAlert } from "../..";

describe("ErrorAlert", () => {
  const gaps = /** @type {const} */ (["large", "medium", "small"]);
  const baseProps = {
    error: new Error("some error message"),
    summary: "Some error summary",
  };
  const baseOptions = {
    props: baseProps,
    target: document.body,
  };

  afterEach(cleanup);

  it("should render the `ErrorAlert` component", () => {
    const { container } = render(ErrorAlert, baseOptions);

    expect(container.firstElementChild).toMatchSnapshot();
  });

  it("should pass additional class names and attributes to the rendered element", () => {
    const props = {
      ...baseProps,
      className: "foo bar",
      id: "some-id",
    };
    const { component } = render(ErrorAlert, { ...baseOptions, props });
    const element = component.getRootElement();

    expect(element).toHaveClass(
      "dusk-error-alert",
      "dusk-error-alert--gap--medium",
      "foo",
      "bar",
    );
    expect(element).toHaveAttribute("id", props.id);
  });

  it.each(gaps)(
    'should render the component applying the desired "%s" gap',
    (gap) => {
      const props = { ...baseProps, gap };
      const { component } = render(ErrorAlert, {
        ...baseOptions,
        props,
      });
      const element = component.getRootElement();

      expect(element).toHaveClass(`dusk-error-alert--gap--${gap}`);
    },
  );

  it("should react to prop changes", async () => {
    const { component, rerender } = render(ErrorAlert, baseOptions);
    const element = component.getRootElement();

    await rerender({
      className: "baz",
      error: new Error("some new error"),
      gap: gaps[1],
      summary: "new error summary",
    });

    expect(element).toHaveClass("baz", `dusk-error-alert--gap--${gaps[1]}`);
    expect(
      element.querySelector(".dusk-error-details__summary"),
    ).toHaveTextContent("new error summary");
    expect(
      element.querySelector(".dusk-error-details__error"),
    ).toHaveTextContent("some new error");
  });

  it("should render the default icon and no description by default", () => {
    const { component } = render(ErrorAlert, baseOptions);
    const element = component.getRootElement();

    expect(element.querySelector("path")).toHaveAttribute("d", mdiCloseThick);
    expect(element.querySelector(".dusk-error-alert__text")).toBeNull();
    expect(
      element.querySelector(".dusk-error-details__summary"),
    ).toHaveTextContent(baseProps.summary);
  });

  it("should render a custom icon and fall back to the default one", async () => {
    const { component, rerender } = render(ErrorAlert, {
      ...baseOptions,
      props: { ...baseProps, icon: mdiAlertOutline },
    });
    const element = component.getRootElement();

    expect(element.querySelector("path")).toHaveAttribute("d", mdiAlertOutline);

    await rerender({ icon: undefined });

    expect(element.querySelector("path")).toHaveAttribute("d", mdiCloseThick);

    await rerender({ icon: mdiAlertOutline });
    // @ts-expect-error untyped callers may pass `null`
    await rerender({ icon: null });

    expect(element.querySelector("path")).toHaveAttribute("d", mdiCloseThick);
  });

  it("should render the summary and description, moving the error under Details", () => {
    const props = {
      ...baseProps,
      description: "The node rejected the transaction.",
      error: new Error("refused \u202E0001\u202C"),
    };
    const { component } = render(ErrorAlert, { ...baseOptions, props });
    const element = component.getRootElement();

    expect(
      element.querySelector(
        ".dusk-error-alert__text > b.dusk-error-alert__summary",
      ),
    ).toHaveTextContent(props.summary);
    expect(
      element.querySelector(
        ".dusk-error-alert__text > p.dusk-error-alert__description",
      ),
    ).toHaveTextContent(props.description);
    expect(
      element.querySelector(
        ".dusk-error-alert__error-details .dusk-error-details__summary",
      ),
    ).toHaveTextContent("Details");
    expect(
      element.querySelector(".dusk-error-details__error")?.textContent?.trim(),
    ).toBe("refused \\u202e0001\\u202c");
    expect(element).toMatchSnapshot();
  });

  it("should switch between the default and description layouts", async () => {
    const { component, rerender } = render(ErrorAlert, baseOptions);
    const element = component.getRootElement();
    const getDetailsSummary = () =>
      element.querySelector(".dusk-error-details__summary");

    await rerender({ description: "Some description" });

    expect(element.querySelector(".dusk-error-alert__text")).not.toBeNull();
    expect(getDetailsSummary()).toHaveTextContent("Details");

    await rerender({ description: "" });

    expect(element.querySelector(".dusk-error-alert__text")).toBeNull();
    expect(getDetailsSummary()).toHaveTextContent(baseProps.summary);
  });
});
