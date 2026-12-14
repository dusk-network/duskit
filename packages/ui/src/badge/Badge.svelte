<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps, StatusType } from "../__shared__/types.js";

  import "@duskit/css/primitives/badge.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLSpanElement>> {
    text?: string;
    variant?: "neutral" | StatusType;
  }

  let { className, text = "", variant = "neutral", ...rest }: Props = $props();

  let rootElement: HTMLSpanElement;

  export const getRootElement = () => rootElement;
</script>

<span
  bind:this={rootElement}
  {...rest}
  class={["dusk-badge", `dusk-badge--variant--${variant}`, className]}
  >{text}</span
>
