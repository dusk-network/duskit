<script lang="ts" module>
  export type TextboxType =
    | "email"
    | "hidden"
    | "multiline"
    | "number"
    | "password"
    | "search"
    | "tel"
    | "text"
    | "url";
</script>

<script lang="ts" generics="T extends TextboxType = 'text'">
  import type {
    FormEventHandler,
    HTMLInputAttributes,
    HTMLTextareaAttributes,
  } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "@duskit/css/primitives/textbox.css";

  type Props = ElementProps<HTMLInputAttributes, "oninput" | "type" | "value"> &
    Pick<HTMLTextareaAttributes, "cols" | "rows" | "wrap"> & {
      oninput?: FormEventHandler<HTMLInputElement | HTMLTextAreaElement>;
      type?: T;
      value?: T extends "number" ? number : string;
    };

  let {
    className,
    oninput,
    type = "text" as T,
    value = $bindable(),
    ...rest
  }: Props = $props();

  let rootElement = $state.raw() as HTMLInputElement | HTMLTextAreaElement;

  export const getRootElement = () => rootElement;

  export function focus() {
    rootElement?.focus();
  }

  export function select() {
    rootElement?.select();
  }

  /**
   * Needed, as the value cannot be bound to the input element
   * when the type is set dynamically
   */
  function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
    const target = event.currentTarget;

    value = (
      target.type === "number" ? target.valueAsNumber : target.value
    ) as Props["value"];
    oninput?.(event);
  }

  const classes = $derived(["dusk-textbox", `dusk-textbox-${type}`, className]);
</script>

{#if type === "multiline"}
  <textarea
    {...rest as HTMLTextareaAttributes}
    class={classes}
    bind:this={rootElement}
    bind:value
    {oninput}></textarea>
{:else}
  <input
    {...rest}
    class={classes}
    {type}
    value={value ?? (type === "number" ? 0 : "")}
    bind:this={rootElement}
    oninput={handleInput}
  />
{/if}
