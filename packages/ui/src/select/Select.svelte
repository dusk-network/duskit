<script lang="ts">
  import type { HTMLSelectAttributes } from "svelte/elements";

  import type { ElementProps, OptionItem } from "../__shared__/types.js";

  import "@duskit/css/primitives/select.css";

  type Options = OptionItem[] | string[];

  interface Props extends ElementProps<HTMLSelectAttributes, "value"> {
    /** A list of options, or lists of options keyed by their group's label. */
    options: Record<string, Options> | Options;
    value?: string;
  }

  let { className, options, value = $bindable(), ...rest }: Props = $props();

  let rootElement: HTMLSelectElement;

  export const getRootElement = () => rootElement;
</script>

{#snippet optionList(items: Options)}
  {#each items as option (typeof option === "string" ? option : option.value)}
    {@const item: OptionItem =
      typeof option === "string" ? { value: option } : option}
    <option disabled={item.disabled} value={item.value}>
      {item.label ?? item.value}
    </option>
  {/each}
{/snippet}

<select
  bind:this={rootElement}
  {...rest}
  bind:value
  class={["dusk-select", className]}
>
  {#if Array.isArray(options)}
    {@render optionList(options)}
  {:else}
    {#each Object.entries(options) as [label, opts] (label)}
      <optgroup {label}>
        {@render optionList(opts)}
      </optgroup>
    {/each}
  {/if}
</select>
