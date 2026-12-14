import { fireEvent } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { Badge, Table, type TableDescriptor } from "../index.js";

import { itForwardsAttributes, mount } from "./helpers.svelte.js";

type User = { email: string; id: number; name: string; posts: number };

describe("Table", () => {
  const testData: User[] = [
    { email: "jane.doe@example.com", id: 2, name: "Jane Doe", posts: 15 },
    { email: "john.doe@example.com", id: 1, name: "John Doe", posts: 5 },
    { email: "mario.rossi@example.com", id: 3, name: "Mario Rossi", posts: 25 },
  ];
  const descriptors: TableDescriptor<User>[] = [
    { label: "Full Name", name: "name", sortable: true },
    { label: "Email Address", name: "email", sortable: false },
    {
      label: "Post Count",
      name: "posts",
      renderer: (value, user) => `Total: ${value} (${user.id})`,
      sortable: true,
    },
    {
      label: "Actions",
      name: "actions",
      renderer: {
        component: Badge,
        getProps: (row) => ({ text: `Edit ${row.name}` }),
      },
    },
  ];
  const baseProps = { data: testData, descriptors };

  const getTexts = (root: HTMLElement, selector: string) =>
    Array.from(root.querySelectorAll(selector), (element) =>
      element.textContent?.trim(),
    );
  const getColumn = (root: HTMLElement, name: string) =>
    getTexts(root, `td[data-column="${name}"]`);

  it("should render the Table component using the provided descriptors", () => {
    // a plain column, one with a function renderer and one with a component
    const { root } = mount(Table, {
      data: testData.slice(0, 1),
      descriptors: descriptors.filter(({ name }) => name !== "email"),
    });

    expect(root).toMatchSnapshot();
  });

  it("should render a row for each element of the data, using the renderers", () => {
    const { root } = mount(Table, baseProps);

    expect(getColumn(root, "name")).toStrictEqual([
      "Jane Doe",
      "John Doe",
      "Mario Rossi",
    ]);
    expect(getColumn(root, "posts")).toStrictEqual([
      "Total: 15 (2)",
      "Total: 5 (1)",
      "Total: 25 (3)",
    ]);
    expect(
      getTexts(root, 'td[data-column="actions"] > .dusk-badge'),
    ).toStrictEqual(["Edit Jane Doe", "Edit John Doe", "Edit Mario Rossi"]);
  });

  it("should auto-generate headers and content if descriptors are not provided", () => {
    const { root } = mount(Table, { data: [testData[0]] });

    expect(getTexts(root, "th")).toStrictEqual([
      "email",
      "id",
      "name",
      "posts",
    ]);
    expect(getTexts(root, "td")).toStrictEqual([
      "jane.doe@example.com",
      "2",
      "Jane Doe",
      "15",
    ]);
    expect(root.querySelector("th button")).toBeNull();
  });

  it.each([
    ["only the headers if descriptors are provided", descriptors, 4],
    ["an empty table if descriptors aren't provided", undefined, 0],
  ])(
    "should render %s and the data array is empty",
    (_, tableDescriptors, expectedHeaders) => {
      const { root } = mount(Table, {
        data: [],
        descriptors: tableDescriptors,
      });

      expect(root.querySelectorAll("th")).toHaveLength(expectedHeaders);
      expect(root.querySelectorAll("tbody tr")).toHaveLength(0);
    },
  );

  it("should use descriptor names if labels are not provided", () => {
    const { root } = mount(Table, {
      ...baseProps,
      descriptors: descriptors.map((d) => ({ ...d, label: undefined })),
    });

    expect(getTexts(root, "th")).toStrictEqual([
      "name",
      "email",
      "posts",
      "actions",
    ]);
  });

  itForwardsAttributes(Table, baseProps, "dusk-table");

  it("should react to prop changes, rendering a caption if the consumer provides one", async () => {
    const { rerender, root } = mount(Table, baseProps);

    expect(root.querySelector("caption")).toBeNull();

    await rerender({
      caption: "List of users",
      data: testData.slice(1),
      descriptors: [
        {
          label: "New name label",
          name: "name",
          renderer: {
            component: Badge,
            getProps: (value: string, row: User) => ({
              text: `${row.id} - ${value}`,
            }),
          },
        },
        { label: "Custom", name: "custom", renderer: () => "N/A" },
      ],
    });

    expect(root.querySelector("caption")).toHaveTextContent("List of users");
    expect(getTexts(root, "th")).toStrictEqual(["New name label", "Custom"]);
    expect(getTexts(root, "td")).toStrictEqual([
      "1 - John Doe",
      "N/A",
      "3 - Mario Rossi",
      "N/A",
    ]);
  });

  it("should use the native hidden attribute on hidden headers and cells", () => {
    const { root } = mount(Table, {
      data: testData.slice(0, 1),
      descriptors: [
        { name: "name" },
        { hidden: true, name: "email" },
        { hidden: false, name: "posts" },
      ],
    });

    for (const [tag, block] of [
      ["th", "dusk-table__head-cell"],
      ["td", "dusk-table__cell"],
    ]) {
      const cells = Array.from(root.querySelectorAll(tag));

      expect(cells.map((cell) => cell.className)).toStrictEqual([
        block,
        `${block} ${block}--hidden`,
        block,
      ]);
      expect(cells.map((cell) => cell.hasAttribute("hidden"))).toStrictEqual([
        false,
        true,
        false,
      ]);
    }
  });

  it("should only show sort buttons for the columns with a truthy `sortable` property", () => {
    const { root } = mount(Table, baseProps);
    const headers = Array.from(root.querySelectorAll("th"));

    expect(
      headers.map((header) => header.querySelector("button") !== null),
    ).toStrictEqual([true, false, true, false]);
  });

  it("should sort data and call `onsort` when a sortable column header is clicked", async () => {
    const onsort = vi.fn();
    const { root } = mount(Table, { ...baseProps, onsort });
    const [nameButton, postsButton] = root.querySelectorAll("th button");
    const ids = { jane: "(2)", john: "(1)", mario: "(3)" };
    const steps = [
      [
        nameButton,
        { column: "name", direction: "ascending" },
        "jane john mario",
      ],
      [
        nameButton,
        { column: "name", direction: "descending" },
        "mario john jane",
      ],
      [nameButton, null, "jane john mario"],
      [
        nameButton,
        { column: "name", direction: "ascending" },
        "jane john mario",
      ],
      [
        postsButton,
        { column: "posts", direction: "ascending" },
        "john jane mario",
      ],
      [
        postsButton,
        { column: "posts", direction: "descending" },
        "mario jane john",
      ],
    ] as const;

    expect(getTexts(root, "th").join()).not.toContain("ending");

    for (const [button, sortState, order] of steps) {
      await fireEvent.click(button);

      expect(onsort).toHaveBeenLastCalledWith(sortState);
      expect(
        Array.from(root.querySelectorAll("th"), (header) =>
          header.getAttribute("aria-sort"),
        ),
      ).toStrictEqual([
        sortState?.column === "name" ? sortState.direction : "none",
        "none",
        sortState?.column === "posts" ? sortState.direction : "none",
        "none",
      ]);
      expect(
        getColumn(root, "posts").map((text) => text?.split(" ").at(-1)),
      ).toStrictEqual(
        order.split(" ").map((name) => ids[name as keyof typeof ids]),
      );
    }

    expect(onsort).toHaveBeenCalledTimes(steps.length);
  });

  it("should keep the sorting when the data changes", async () => {
    const { rerender, root } = mount(Table, baseProps);

    await fireEvent.click(root.querySelector("th button")!);
    await fireEvent.click(root.querySelector("th button")!);
    await rerender({
      data: [
        ...testData,
        { email: "", id: 4, name: "Zoe", posts: 0 },
        { email: "", id: 5, name: "Zoe", posts: 1 },
      ],
    });

    // rows with the same value keep their order
    expect(getColumn(root, "posts")).toStrictEqual([
      "Total: 0 (4)",
      "Total: 1 (5)",
      "Total: 25 (3)",
      "Total: 5 (1)",
      "Total: 15 (2)",
    ]);
  });
});
