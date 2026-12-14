<script lang="ts">
  import type { Snippet } from "svelte";
  import type { AriaRole, SVGAttributes } from "svelte/elements";

  import type { ElementProps, IconSize } from "../__shared__/types.js";

  import "./Icon.css";

  interface Props extends ElementProps<
    SVGAttributes<SVGGElement | SVGSVGElement>,
    "role" | "viewBox"
  > {
    as?: "g" | "svg";
    children?: Snippet;
    path: string;
    /** Ignored when the icon is rendered as a `g` element. */
    role?: AriaRole;
    size?: IconSize;
  }

  let {
    as = "svg",
    children,
    className,
    path,
    role = "graphics-symbol",
    size = "default",
    ...rest
  }: Props = $props();

  let rootElement = $state.raw() as SVGGElement | SVGSVGElement;

  export const getRootElement = () => rootElement;

  const classes = $derived([
    "dusk-icon",
    `dusk-icon--size--${size}`,
    className,
  ]);
</script>

{#if as === "g"}
  <g bind:this={rootElement} {...rest} class={classes}>
    <rect class="dusk-icon__bounding-box" />
    <path d={path} />
    {@render children?.()}
  </g>
{:else}
  <svg
    bind:this={rootElement}
    {...rest}
    class={classes}
    {role}
    viewBox="0 0 24 24"
  >
    <path d={path} />
    {@render children?.()}
  </svg>
{/if}
