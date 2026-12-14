<script lang="ts">
  import type { ChangeEventHandler, HTMLAttributes } from "svelte/elements";

  import { getUniqueId } from "../__shared__/getUniqueId.js";
  import type { ElementProps } from "../__shared__/types.js";
  import Checkbox from "../checkbox/Checkbox.svelte";

  import "./Agreement.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "id" | "onchange" | "tabindex"
  > {
    checked?: boolean;
    controlId?: string;
    disabled?: boolean;
    label?: string;
    name: string;
    /** Called when the checkbox is toggled. */
    onchange?: ChangeEventHandler<HTMLInputElement>;
  }

  let {
    checked = $bindable(),
    className,
    controlId = getUniqueId("dusk-checkbox"),
    disabled = false,
    label,
    name,
    onchange,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;
</script>

<div bind:this={rootElement} {...rest} class={["dusk-agreement", className]}>
  <Checkbox
    bind:checked
    {onchange}
    className="dusk-agreement__checkbox"
    id={controlId}
    {name}
    {disabled}
    tabindex={0}
  />
  <label for={controlId} class="dusk-agreement__label">
    {label}
  </label>
</div>
