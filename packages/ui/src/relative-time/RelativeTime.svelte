<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLTimeAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";
  import { getRelativeTimeString, getRelativeTimeUnit } from "../date/index.js";
  import Rerender from "../rerender/Rerender.svelte";

  import "./RelativeTime.css";

  interface Props extends ElementProps<
    HTMLTimeAttributes,
    "children" | "datetime"
  > {
    autoRefresh?: boolean;
    /** Receives the relative time string, replacing its plain rendering. */
    children?: Snippet<[string]>;
    date: Date;
  }

  let {
    autoRefresh = false,
    children: content,
    className,
    date,
    ...rest
  }: Props = $props();

  let rootElement: HTMLTimeElement;

  export const getRootElement = () => rootElement;

  const generateValue = $derived.by(() => {
    const d = date;

    return () => getRelativeTimeString(d, "long");
  });
  const interval = $derived.by(() => {
    const d = date;

    return () => getRelativeTimeUnit(d.getTime() - Date.now()).factor;
  });
</script>

{#snippet relativeTime(value: string)}
  {#if content}
    {@render content(value)}
  {:else}
    {value}
  {/if}
{/snippet}

<time
  bind:this={rootElement}
  {...rest}
  class={["dusk-relative-time", className]}
  datetime={date.toISOString()}
>
  {#if autoRefresh}
    <Rerender {generateValue} {interval}>
      {#snippet children(value)}
        {@render relativeTime(value as string)}
      {/snippet}
    </Rerender>
  {:else}
    {@render relativeTime(getRelativeTimeString(date, "long"))}
  {/if}
</time>
