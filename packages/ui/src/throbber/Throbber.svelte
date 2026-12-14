<script lang="ts">
  import type { SVGAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "./Throbber.css";

  interface Props extends ElementProps<
    SVGAttributes<SVGSVGElement>,
    "height" | "role" | "viewBox" | "width"
  > {
    /** The animation duration in milliseconds. */
    duration?: number;
    /** The throbber's size in pixels. */
    size?: number;
  }

  let { className, duration = 1800, size = 64, ...rest }: Props = $props();

  let rootElement: SVGSVGElement;

  export const getRootElement = () => rootElement;

  const path = [
    "M75.4 126.63",
    "a11.43 11.43 0 0 1-2.1-22.65 ",
    "40.9 40.9 0 0 0 30.5-30.6 ",
    "11.4 11.4 0 1 1 22.27 4.87",
    "h.02",
    "a63.77 63.77 0 0 1-47.8 48.05",
    "v-.02",
    "a11.38 11.38 0 0 1-2.93.37",
    "z",
  ].join("");
</script>

<svg
  bind:this={rootElement}
  {...rest}
  class={["dusk-throbber", className]}
  height={`${size}px`}
  role="progressbar"
  viewBox="0 0 128 128"
  width={`${size}px`}
>
  <g>
    <path d={path} />
    <animateTransform
      attributeName="transform"
      dur={`${duration}ms`}
      from="0 64 64"
      repeatCount="indefinite"
      to="360 64 64"
      type="rotate"
    />
  </g>
</svg>
