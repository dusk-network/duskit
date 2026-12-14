<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  import { getUniqueId } from "../__shared__/getUniqueId.js";
  import type { ElementProps } from "../__shared__/types.js";

  import "./Checkbox.css";

  interface Props extends ElementProps<
    HTMLInputAttributes,
    "checked" | "disabled" | "id" | "name" | "tabindex" | "type"
  > {
    checked?: boolean;
    disabled?: boolean;
    id?: string;
    name: string;
    tabindex?: number;
  }

  let {
    checked = $bindable(),
    className,
    disabled = false,
    id = getUniqueId("dusk-checkbox"),
    name,
    tabindex,
    ...rest
  }: Props = $props();

  let rootElement: HTMLInputElement;

  export const getRootElement = () => rootElement;
</script>

<input
  bind:this={rootElement}
  {...rest}
  bind:checked
  class={["dusk-checkbox", className]}
  {disabled}
  {id}
  {name}
  {tabindex}
  type="checkbox"
/>
