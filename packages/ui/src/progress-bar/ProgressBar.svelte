<script lang="ts">
  import { expoOut } from "svelte/easing";
  import type { HTMLAttributes } from "svelte/elements";
  import { Tween } from "svelte/motion";

  import type { ElementProps } from "../__shared__/types.js";

  import "./ProgressBar.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "aria-valuemax" | "aria-valuemin" | "aria-valuenow" | "dir" | "role"
  > {
    direction?: "ltr" | "rtl";
    easing?: (t: number) => number;
    motionDuration?: number;
    size?: "default" | "small";
    value?: number;
  }

  let {
    className,
    direction,
    easing,
    motionDuration,
    size = "default",
    value,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  const DEFAULT_PROGRESS_BAR_MOTION_DURATION = 400;

  const progress = new Tween(0);

  $effect.pre(() => {
    if (value === undefined) {
      progress.set(0);
    } else {
      progress.set(Math.min(Math.max(value, 0), 100), {
        duration: motionDuration ?? DEFAULT_PROGRESS_BAR_MOTION_DURATION,
        easing: easing ?? expoOut,
      });
    }
  });
</script>

<div
  bind:this={rootElement}
  {...rest}
  aria-valuemax={value === undefined ? undefined : 100}
  aria-valuemin={value === undefined ? undefined : 0}
  aria-valuenow={value === undefined ? undefined : Math.round(progress.current)}
  class={["dusk-progress-bar", `dusk-progress-bar--size--${size}`, className]}
  dir={direction ?? "ltr"}
  role="progressbar"
>
  <div
    class={[
      "dusk-progress-bar__filler",
      value === undefined && "dusk-progress-bar__filler--undetermined",
    ]}
    style={value !== undefined ? `width: ${progress.current}%` : undefined}
  ></div>
</div>
