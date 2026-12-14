<script lang="ts" module>
  export type HeadingProminence =
    | "hero"
    | "major"
    | "strong"
    | "standard"
    | "minor"
    | "subtle";

  export type HeadingTag =
    | "div"
    | "h1"
    | "h2"
    | "h3"
    | "h4"
    | "h5"
    | "h6"
    | "span";

  export type HeadingTextAlign = "center" | "end" | "start";

  export type HeadingVariant =
    | "bracketed-neutral"
    | "bracketed-primary"
    | "bracketed-secondary"
    | "plain";
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "./Heading.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLElement>> {
    as: HeadingTag;
    children?: Snippet;
    mono?: boolean;
    prominence: HeadingProminence;
    textAlign?: HeadingTextAlign;
    uppercase?: boolean;
    variant?: HeadingVariant;
  }

  let {
    as,
    children,
    className,
    mono = false,
    prominence,
    textAlign,
    uppercase = false,
    variant = "plain",
    ...rest
  }: Props = $props();

  let rootElement: HTMLElement;

  export const getRootElement = () => rootElement;
</script>

<svelte:element
  this={as}
  bind:this={rootElement}
  {...rest}
  class={[
    "dusk-heading",
    mono && "dusk-heading--mono",
    `dusk-heading--prominence--${prominence}`,
    `dusk-heading--variant--${variant}`,
    textAlign && `dusk-heading--align--${textAlign}`,
    uppercase && "dusk-heading--uppercase",
    className,
  ]}
>
  {#if variant.startsWith("bracketed-")}
    <span aria-hidden="true" class="dusk-heading__decoration">[</span
    >{@render children?.()}<span
      aria-hidden="true"
      class="dusk-heading__decoration">]</span
    >
  {:else}
    {@render children?.()}
  {/if}
</svelte:element>
