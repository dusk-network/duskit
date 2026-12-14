<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "./Anchor.css";

  interface Props extends ElementProps<HTMLAnchorAttributes, "href"> {
    children?: Snippet;
    href: string;
  }

  let { children, className, href, ...rest }: Props = $props();

  let rootElement: HTMLAnchorElement;

  export const getRootElement = () => rootElement;
</script>

<a bind:this={rootElement} {...rest} class={["dusk-anchor", className]} {href}>
  {@render children?.()}
</a>
