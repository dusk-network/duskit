<script lang="ts">
  import type { ChangeEventHandler, HTMLAttributes } from "svelte/elements";

  import { getUniqueId } from "../__shared__/getUniqueId.js";
  import type { ElementProps, OptionItem } from "../__shared__/types.js";

  import "./ExclusiveChoice.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "onchange" | "role"
  > {
    name?: string;
    /** Called when one of the radio buttons is selected. */
    onchange?: ChangeEventHandler<HTMLInputElement>;
    options: OptionItem[] | string[];
    value: string;
  }

  let {
    className,
    name,
    onchange,
    options,
    value = $bindable(),
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  const baseId = getUniqueId("dusk-exclusive-choice");
</script>

<div
  bind:this={rootElement}
  {...rest}
  class={["dusk-exclusive-choice", className]}
  role="radiogroup"
>
  {#each options as option (option)}
    {@const item: OptionItem =
      typeof option === "string" ? { value: option } : option}
    {@const id = `${baseId}-${item.value}`}
    <input
      bind:group={value}
      class="dusk-exclusive-choice__radio"
      checked={item.value === value}
      disabled={item.disabled}
      {id}
      name={name ?? baseId}
      {onchange}
      type="radio"
      value={item.value}
    />
    <label class="dusk-exclusive-choice__label" for={id}
      >{item.label ?? item.value}</label
    >
  {/each}
</div>
