<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { AnyComponent } from "../__shared__/types.js";

  type Row = Record<string, any>;

  export type TableCellDataComponentRenderer<
    T extends Row,
    K extends keyof T,
    C extends AnyComponent = AnyComponent,
  > = {
    component: C;
    getProps: (value: T[K], row: T) => ComponentProps<C>;
  };

  export type TableCellDataRenderer<T extends Row, K extends keyof T> = (
    value: T[K],
    row: T,
  ) => string;

  export type TableCellCustomRenderer<T extends Row> = (row: T) => string;

  export type TableCellDataCustomComponentRenderer<
    T extends Row,
    C extends AnyComponent = AnyComponent,
  > = {
    component: C;
    getProps: (row: T) => ComponentProps<C>;
  };

  type TableColumnDescriptor = {
    /**
     * Determines whether the column is hidden or not.
     * If omitted the column will be visible.
     *
     * @default false
     */
    hidden?: boolean;

    /**
     * The text to display in the column header.
     * If omitted, the value of the `name` property will be used.
     */
    label?: string;

    /**
     * Determines if the column can be sorted by the user.
     * If omitted, the column will not be sortable.
     *
     * @default false
     */
    sortable?: boolean;
  };

  export type TableDataDescriptor<
    T extends Row,
    K extends keyof T,
  > = TableColumnDescriptor & {
    /**
     * The key of the data object `T` to be displayed in this column.
     * This value is used to access the data for each row.
     */
    name: K;

    /**
     * Optional custom renderer for the cell's content.
     * Can be a function that returns a string, or an object specifying a
     * Svelte component to render. If omitted, the data value is cast to a string.
     */
    renderer?:
      | TableCellDataComponentRenderer<T, K>
      | TableCellDataRenderer<T, K>;
  };

  export type TableCustomDescriptor<T extends Row> = TableColumnDescriptor & {
    /**
     * A unique identifier for a custom column that does not directly map
     * to a key of the data object `T`.
     */
    name: Exclude<string, keyof T>;

    /**
     * Required renderer for the custom column's content.
     * Can be a function that returns a string, or an object specifying a
     * Svelte component to render, based on the entire row data.
     */
    renderer:
      | TableCellDataCustomComponentRenderer<T>
      | TableCellCustomRenderer<T>;
  };

  export type TableDescriptor<T extends Row> =
    | { [K in keyof T]: TableDataDescriptor<T, K> }[keyof T]
    | TableCustomDescriptor<T>;

  export type TableSortState = {
    column: string;
    direction: "ascending" | "descending";
  } | null;
</script>

<script lang="ts" generics="T extends Row = Row">
  import { mdiArrowDownBold, mdiArrowUpBold, mdiArrowUpDown } from "@mdi/js";
  import type { HTMLTableAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";
  import Button from "../button/Button.svelte";

  import "./Table.css";

  interface Props extends ElementProps<HTMLTableAttributes> {
    caption?: string;
    data: T[];
    descriptors?: Array<TableDescriptor<T>>;
    /** Called with the new sort state, `null` when the sorting is removed. */
    onsort?: (sortState: TableSortState) => void;
  }

  let { caption, className, data, descriptors, onsort, ...rest }: Props =
    $props();

  let rootElement: HTMLTableElement;

  export const getRootElement = () => rootElement;

  let sortState: TableSortState = $state(null);

  const sortIcons = {
    ascending: mdiArrowUpBold,
    descending: mdiArrowDownBold,
    none: mdiArrowUpDown,
  };

  const tableDescriptors = $derived<Array<TableDescriptor<T>>>(
    descriptors ??
      Object.keys(data[0] ?? {}).map((name) => ({ name, sortable: false })),
  );
  const sortedData = $derived.by(() => {
    if (sortState === null) {
      return data;
    }

    const { column, direction } = sortState;
    const sign = direction === "ascending" ? 1 : -1;

    return [...data].sort(
      (a, b) =>
        sign * (a[column] < b[column] ? -1 : a[column] > b[column] ? 1 : 0),
    );
  });

  /** The renderers of a custom column, one without data, take the row alone. */
  const getRendererArgs = (row: T, columnName: string) =>
    (columnName in row ? [row[columnName], row] : [row]) as [any, any];

  /** Sorting goes from ascending to descending to none. */
  function toggleSort(column: string) {
    if (column !== sortState?.column) {
      sortState = { column, direction: "ascending" };
    } else if (sortState.direction === "ascending") {
      sortState = { column, direction: "descending" };
    } else {
      sortState = null;
    }

    onsort?.(sortState && { ...sortState });
  }
</script>

<table bind:this={rootElement} {...rest} class={["dusk-table", className]}>
  {#if caption}
    <caption class="dusk-table__caption">{caption}</caption>
  {/if}
  <thead class="dusk-table__head">
    <tr class="dusk-table__row">
      {#each tableDescriptors as descriptor (descriptor.name)}
        {@const columnText = descriptor.label ?? String(descriptor.name)}
        {@const hidden = descriptor.hidden ?? false}
        {@const ariaSort =
          sortState?.column === descriptor.name ? sortState.direction : "none"}
        <th
          aria-sort={ariaSort}
          class={[
            "dusk-table__head-cell",
            hidden && "dusk-table__head-cell--hidden",
          ]}
          data-column={descriptor.name}
          {hidden}
          scope="col"
        >
          {#if descriptor.sortable}
            <Button
              className="dusk-table__sort-button"
              icon={{ path: sortIcons[ariaSort], position: "after" }}
              onclick={() => toggleSort(String(descriptor.name))}
              size="small"
              text={columnText}
              variant="naked"
            />
          {:else}
            <span class="dusk-table__head-cell-text">{columnText}</span>
          {/if}
        </th>
      {/each}
    </tr>
  </thead>
  <tbody class="dusk-table__body">
    {#each sortedData as row (row)}
      <tr class="dusk-table__row">
        {#each tableDescriptors as descriptor (descriptor.name)}
          {@const columnName = descriptor.name as string}
          {@const hidden = descriptor.hidden ?? false}
          {@const renderer = descriptor.renderer}
          {@const args = getRendererArgs(row, columnName)}
          <td
            class={["dusk-table__cell", hidden && "dusk-table__cell--hidden"]}
            data-column={columnName}
            {hidden}
          >
            {#if typeof renderer === "function"}
              {renderer(...args)}
            {:else if renderer}
              <renderer.component {...renderer.getProps(...args)} />
            {:else}
              {String(row[columnName])}
            {/if}
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
