import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { ExclusiveChoice } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

vi.mock("../__shared__/getUniqueId.js", () => ({
  getUniqueId: () => "generated-id",
}));

describe("ExclusiveChoice", () => {
  const stringOptions = ["one", "two", "three", "four"];
  const labelledOptions = [
    { label: "one", value: "1" },
    { disabled: false, label: "two", value: "2" },
    { disabled: true, label: "three", value: "3" },
    { label: "four", value: "4" },
  ];
  const unlabelledOptions = ["1", "2", "3", "4"].map((value) => ({ value }));
  const baseProps = { options: labelledOptions, value: "2" };

  /**
   * Each choice as `name|id|value|label`, with a `*` for the checked one
   * and a `!` for the disabled ones, after checking it's properly labelled.
   */
  function getChoices(root: HTMLElement) {
    const radios = root.querySelectorAll<HTMLInputElement>("input[type=radio]");
    const labels = root.querySelectorAll("label");

    expect(labels).toHaveLength(radios.length);

    return Array.from(radios, (radio, idx) => {
      expect(labels[idx]).toHaveAttribute("for", radio.id);

      return [
        radio.name,
        radio.id,
        radio.value,
        labels[idx].textContent,
        (radio.checked ? "*" : "") + (radio.disabled ? "!" : ""),
      ].join("|");
    });
  }

  it("should render the `ExclusiveChoice` component and assign a name to the radio inputs if it's not provided", () => {
    const { root } = mount(ExclusiveChoice, baseProps);

    expect(root).toMatchSnapshot();
    expect(getChoices(root)).toStrictEqual([
      "generated-id|generated-id-1|1|one|",
      "generated-id|generated-id-2|2|two|*",
      "generated-id|generated-id-3|3|three|!",
      "generated-id|generated-id-4|4|four|",
    ]);
  });

  it("should accept a custom name for the radio elements and options without labels, using their value as labels", () => {
    const { root } = mount(ExclusiveChoice, {
      name: "my-name",
      options: unlabelledOptions,
      value: "4",
    });

    expect(getChoices(root)).toStrictEqual([
      "my-name|generated-id-1|1|1|",
      "my-name|generated-id-2|2|2|",
      "my-name|generated-id-3|3|3|",
      "my-name|generated-id-4|4|4|*",
    ]);
  });

  itForwardsAttributes(ExclusiveChoice, baseProps, "dusk-exclusive-choice");

  it("should forward the change event to the radio elements", async () => {
    const onchange = vi.fn();
    const { root } = mount(ExclusiveChoice, { ...baseProps, onchange });
    const target = root.querySelector("input[value='4']")!;

    await fireEvent.click(target);

    expect(onchange).toHaveBeenCalledExactlyOnceWith(expect.any(Event));
    expect(target).toBeChecked();
    expect(root.querySelector("input[value='2']")).not.toBeChecked();
  });

  it("should react to prop changes, accepting an array of strings as options", async () => {
    const { rerender, root } = mount(ExclusiveChoice, baseProps);

    await rerender({
      className: "baz",
      name: "new-name",
      options: stringOptions,
      value: "two",
    });

    expect(root).toHaveClass("baz");
    expect(getChoices(root)).toStrictEqual([
      "new-name|generated-id-one|one|one|",
      "new-name|generated-id-two|two|two|*",
      "new-name|generated-id-three|three|three|",
      "new-name|generated-id-four|four|four|",
    ]);

    await rerender({ value: "three" });

    expect(root.querySelector("input[value='three']")).toBeChecked();
  });
});
