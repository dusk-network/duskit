import { mdiCheckDecagramOutline } from "@mdi/js";
import { describe, expect, it, vi } from "vitest";

import { Stepper } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/getUniqueId.js", () => ({
  getUniqueId: () => "dusk-stepper-some-generated-id",
}));

describe("Stepper", () => {
  const baseProps = {
    activeStep: 2,
    steps: [
      { label: "foo" },
      { label: "bar" },
      { label: "baz" },
      { label: "qux" },
      { iconPath: mdiCheckDecagramOutline, label: "quux" },
    ],
  };

  /** The state of each step: processed (`+`), current (`*`) or pending (`-`). */
  const getProgress = (root: HTMLElement) =>
    Array.from(root.querySelectorAll(".dusk-stepper__step"), (step) =>
      step.hasAttribute("aria-current")
        ? "*"
        : step.classList.contains("dusk-stepper__step--processed")
          ? "+"
          : "-",
    ).join("");

  const getVisibleLabels = (root: HTMLElement) =>
    Array.from(
      root.querySelectorAll(
        ".dusk-stepper__step-label:not(.dusk-stepper__step-label--invisible)",
      ),
      (label) => label.textContent?.trim(),
    );

  it("should render the `Stepper` component accepting an array of `StepperStep` objects as steps", async () => {
    const { rerender, root } = mount(Stepper, baseProps);

    // a processed, a current and a pending step are enough to show the markup
    expect(
      mount(Stepper, { activeStep: 1, steps: baseProps.steps.slice(2) }).root,
    ).toMatchSnapshot();
    expect(getProgress(root)).toBe("++*--");
    expect(getVisibleLabels(root)).toStrictEqual(["baz"]);

    await rerender({ activeStep: 3 });

    expect(getProgress(root)).toBe("+++*-");
    expect(getVisibleLabels(root)).toStrictEqual(["qux"]);
    expect(root.style.getPropertyValue("--_stepper-progress-size")).toBe("60%");
  });

  it("should render the `Stepper` component accepting a number as the amount of steps", async () => {
    const { rerender, root } = mount(Stepper, { ...baseProps, steps: 4 });
    const steps = root.querySelectorAll(".dusk-stepper__step");

    expect(Array.from(steps, (step) => step.textContent?.trim())).toStrictEqual(
      ["1", "2", "3", "4"],
    );
    expect(root.children).toHaveLength(4);
    expect(steps[0]).not.toHaveAttribute("aria-labelledby");
    expect(getProgress(root)).toBe("++*-");
    expect(root.style.getPropertyValue("--_stepper-columns")).toBe("4");
    expect(root.style.getPropertyValue("--_stepper-progress-size")).toBe("50%");

    await rerender({ activeStep: 3 });

    expect(getProgress(root)).toBe("+++*");
  });

  it("should render nothing with less than two steps", () => {
    expect(mount(Stepper, { activeStep: 0, steps: 1 }).root).toBeNull();
  });

  it("should render the `Stepper` with all step labels being displayed, if the right flag is provided", () => {
    const { root } = mount(Stepper, {
      ...baseProps,
      showStepLabelWhenInactive: true,
    });

    expect(getVisibleLabels(root)).toStrictEqual([
      "foo",
      "bar",
      "baz",
      "qux",
      "quux",
    ]);
  });

  itForwardsAttributes(Stepper, baseProps, "dusk-stepper");

  it("should allow to hide the step numbers", () => {
    const { root } = mount(Stepper, { ...baseProps, showStepNumbers: false });
    const steps = root.querySelectorAll(".dusk-stepper__step");

    expect(Array.from(steps, (step) => step.textContent?.trim())).toStrictEqual(
      ["", "", "", "", ""],
    );
    expect(steps[4].querySelector(".dusk-icon")).not.toBeNull();
  });
});
