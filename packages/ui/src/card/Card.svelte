<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps, SurfaceVariant } from "../__shared__/types.js";

  import "@duskit/css/primitives/card.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLElement>> {
    as?: keyof HTMLElementTagNameMap;
    children?: Snippet;
    footer?: Snippet;
    header?: Snippet;
    variant?: SurfaceVariant;
  }

  let {
    as = "div",
    children,
    className,
    footer,
    header,
    variant = "surface",
    ...rest
  }: Props = $props();

  let rootElement: HTMLElement;

  export const getRootElement = () => rootElement;
</script>

<svelte:element
  this={as}
  bind:this={rootElement}
  {...rest}
  class={["dusk-card", `dusk-card--variant--${variant}`, className]}
>
  {#if header}
    <header class="dusk-card__header">
      {@render header()}
    </header>
  {/if}

  {#if children}
    <div class="dusk-card__body">
      {@render children()}
    </div>
  {/if}

  {#if footer}
    <footer class="dusk-card__footer">
      {@render footer()}
    </footer>
  {/if}
</svelte:element>
