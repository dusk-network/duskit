<script lang="ts">
  import {
    mdiCircle,
    mdiNumeric1Circle,
    mdiNumeric2Circle,
    mdiNumeric3Circle,
    mdiNumeric4Circle,
    mdiNumeric5Circle,
    mdiNumeric6Circle,
    mdiNumeric7Circle,
    mdiNumeric8Circle,
    mdiNumeric9Circle,
    mdiNumeric9PlusCircle,
  } from "@mdi/js";
  import type { SVGAttributes } from "svelte/elements";
  import { Tween } from "svelte/motion";

  import type { ElementProps, IconSize } from "../__shared__/types.js";
  import Icon from "../icon/Icon.svelte";
  import { lerp } from "../math/index.js";

  import "./CounterIcon.css";

  interface Props extends ElementProps<
    SVGAttributes<SVGGElement | SVGSVGElement>,
    "role" | "viewBox"
  > {
    baseIconPath: string;
    count: number;
    size?: IconSize;
  }

  let {
    baseIconPath,
    className,
    count,
    size = "default",
    ...rest
  }: Props = $props();

  let rootComponent: Icon;

  export const getRootElement = () =>
    rootComponent.getRootElement() as SVGSVGElement;

  const numberIcons = [
    mdiNumeric9PlusCircle,
    mdiNumeric1Circle,
    mdiNumeric2Circle,
    mdiNumeric3Circle,
    mdiNumeric4Circle,
    mdiNumeric5Circle,
    mdiNumeric6Circle,
    mdiNumeric7Circle,
    mdiNumeric8Circle,
    mdiNumeric9Circle,
  ];

  // Base shape of the bounce animation.
  const bounceShape = [1, 0.97, 0.9, 1.1, 0.9, 1.1, 1.03, 1];

  // Final scale modifier applied to the bounce shape.
  const SCALE_MODIFIER = 0.6;

  /**
   * These arrays map the linear animation timeline to the expected bounce scale.
   *
   * - `ranges`: Represents the normalized progress keyframes of the tween (from 0 to 1).
   * - `outputs`: Represents the corresponding target scale applied at each keyframe.
   *
   * For example, when the animation progress reaches 0.25 (`ranges[1]`),
   * the applied scale will be 0.97 * 0.6 (`outputs[1]`).
   */
  const ranges = [0, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 1];
  const outputs = bounceShape.map((n) => n * SCALE_MODIFIER);

  const progress = new Tween(1, { duration: 1500 });

  /**
   * Interpolates the tweened progress value through
   * the custom bounce ranges.
   */
  function getScale(x: number): number {
    const clampedX = Math.min(Math.max(x, 0), 1);

    // Forces the index to be at least 1, preventing out of bounds
    // errors when the clamped `x` is exactly equal to `ranges[0]`.
    const idx = Math.max(
      1,
      ranges.findIndex((r) => r >= clampedX),
    );
    const percentage =
      (clampedX - ranges[idx - 1]) / (ranges[idx] - ranges[idx - 1]);

    return lerp(outputs[idx - 1], outputs[idx], percentage);
  }

  const numericPath = $derived(
    count === 0 ? "" : count > 9 ? numberIcons[0] : numberIcons[count],
  );
  const scale = $derived(getScale(progress.current));

  /**
   * A new count restarts the animation: the tween is reset to 0
   * instantaneously, then animated back to 1 over the defined duration.
   */
  $effect.pre(() => {
    if (count) {
      progress.set(0, { duration: 0 });
      progress.set(1);
    }
  });
</script>

<Icon
  bind:this={rootComponent}
  {...rest}
  className={[
    "dusk-counter-icon",
    `dusk-counter-icon--size--${size}`,
    className,
  ]}
  path={baseIconPath}
  {size}
>
  {#if numericPath}
    <g
      class="dusk-counter-icon__counter"
      style:transform={`matrix(${scale}, 0, 0, ${scale}, 5, -5)`}
    >
      <path class="dusk-counter-icon__foreground" d={mdiCircle} />
      <path class="dusk-counter-icon__background" d={numericPath} />
    </g>
  {/if}
</Icon>
