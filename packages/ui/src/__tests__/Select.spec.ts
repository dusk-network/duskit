import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Select } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

describe("Select", () => {
  const stringOptions = ["one", "two", "three", "four"];
  const objectOptions = [
    { label: "one", value: "1" },
    { label: "two", value: "2" },
    { disabled: true, label: "three", value: "3" },
    { label: "four", value: "4" },
  ];
  const baseProps = { options: stringOptions };

  /** The rendered options as `value:label`, with a `!` for the disabled ones. */
  const getOptions = (parent: Element) =>
    Array.from(
      parent.querySelectorAll<HTMLOptionElement>(":scope > option"),
      (option) =>
        `${option.value}:${option.label}${option.disabled ? "!" : ""}`,
    );

  const getGroups = (root: HTMLElement) =>
    Object.fromEntries(
      Array.from(root.querySelectorAll("optgroup"), (group) => [
        group.label,
        getOptions(group),
      ]),
    );

  it("should render the Select component, using each string as both label and value", () => {
    const { root } = mount(Select, baseProps);

    expect(getOptions(root)).toStrictEqual([
      "one:one",
      "two:two",
      "three:three",
      "four:four",
    ]);
  });

  it("should accept a change event handler", async () => {
    const onchange = vi.fn();
    const root = mount(Select, { ...baseProps, onchange, value: "two" })
      .root as HTMLSelectElement;

    expect(root.value).toBe("two");

    await fireEvent.change(root, {
      target: root.querySelector("option[value='four']"),
    });

    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange).toHaveBeenCalledWith(expect.any(Event));
    expect(root.value).toBe("four");
  });

  itForwardsAttributes(Select, baseProps, "dusk-select");

  it("should accept an array of objects as options", () => {
    const { root } = mount(Select, { options: objectOptions });

    expect(getOptions(root)).toStrictEqual([
      "1:one",
      "2:two",
      "3:three!",
      "4:four",
    ]);
  });

  it("should use the value as label only if an object is missing it", () => {
    const { root } = mount(Select, {
      options: [{ value: "5" }, { label: "", value: "6" }],
    });

    expect(getOptions(root)).toStrictEqual(["5:5", "6:"]);
  });

  it("should accept a grouped object as `options` and create option groups", () => {
    const { root } = mount(Select, {
      options: {
        "Group one": objectOptions.slice(0, 3),
        "Group two": ["five", "six"],
      },
    });

    expect(root).toMatchSnapshot();
    expect(getOptions(root)).toStrictEqual([]);
    expect(getGroups(root)).toStrictEqual({
      "Group one": ["1:one", "2:two", "3:three!"],
      "Group two": ["five:five", "six:six"],
    });
  });
});
