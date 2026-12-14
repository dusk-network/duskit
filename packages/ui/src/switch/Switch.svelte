<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "./Switch.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "aria-checked" | "aria-disabled" | "onchange" | "role" | "tabindex"
  > {
    checked?: boolean;
    disabled?: boolean;
    /** Called with the new state when the user toggles the switch. */
    onchange?: (checked: boolean) => void;
    tabindex?: number;
  }

  let {
    checked = $bindable(),
    className,
    disabled = false,
    onchange,
    tabindex = 0,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  function toggleSwitch() {
    if (!disabled) {
      checked = !checked;
      onchange?.(checked);
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!disabled && event.key === " ") {
      toggleSwitch();
      event.preventDefault();
    }
  }
</script>

<div
  bind:this={rootElement}
  {...rest}
  aria-checked={checked ?? false}
  aria-disabled={disabled}
  class={[
    "dusk-switch",
    checked && "dusk-switch--checked",
    disabled && "dusk-switch--disabled",
    className,
  ]}
  onclick={toggleSwitch}
  onkeydown={handleKeyDown}
  role="switch"
  tabindex={disabled ? -1 : tabindex}
></div>
