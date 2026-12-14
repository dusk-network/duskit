<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import { observeResize } from "../__shared__/observeResize.js";
  import type { ElementProps } from "../__shared__/types.js";

  import "./MiddleEllipsis.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLElement>> {
    as?: keyof HTMLElementTagNameMap;
    text: string;
  }

  let { as = "pre", className, text, ...rest }: Props = $props();

  let rootElement: HTMLElement;

  export const getRootElement = () => rootElement;

  const ellipsis = "…";

  let availableWidth = -1;
  let computedStyle: CSSStyleDeclaration;
  let context: CanvasRenderingContext2D | null = null;
  let displayText = $state(untrack(() => text));

  function update() {
    if (!context || availableWidth < 0) {
      return;
    }

    context.font = computedStyle.font;

    if ("letterSpacing" in context) {
      context.letterSpacing = computedStyle.letterSpacing;
    }

    if (context.measureText(text).width <= availableWidth) {
      displayText = text;

      return;
    }

    let start = 0;
    let end = text.length;
    let bestFit = text;

    while (start <= end) {
      const mid = Math.floor((start + end) / 2);
      const half = Math.floor(mid / 2);
      const candidate =
        text.slice(0, half) + ellipsis + text.slice(-(mid - half));

      if (context.measureText(candidate).width > availableWidth) {
        end = mid - 1;
      } else {
        bestFit = candidate;
        start = mid + 1;
      }
    }

    // We reached the edge case where there is
    // almost no space available, so we show
    // only the ellipsis.
    if (!bestFit.includes(ellipsis)) {
      bestFit = ellipsis;
    }

    displayText = bestFit;
  }

  onMount(() => {
    computedStyle = getComputedStyle(rootElement);

    const { display: rootDisplay } = computedStyle;

    if (rootDisplay === "inline") {
      console.error(`
        [MiddleEllipsis] Error: the root element ("${as}") has "display: inline".
        An element with a defined size is required to perform the middle ellipsis calculation.
        Please use "display: block" or "display: inline-block" with a defined width.
      `);
    } else if (
      ["inline-block", "inline-flex", "inline-grid"].includes(rootDisplay)
    ) {
      console.warn(`
        [MiddleEllipsis] Warning: the root element ("${as}") has "display: ${rootDisplay}".
        Make sure it has a defined width or switch to "display: block".
      `);
    }

    context = document.createElement("canvas").getContext("2d");

    return observeResize(rootElement, (entry) => {
      availableWidth = entry.contentRect.width;
      update();
    });
  });

  $effect.pre(() => {
    // The text is measured again whenever it changes.
    void text;
    untrack(update);
  });
</script>

<svelte:element
  this={as}
  bind:this={rootElement}
  {...rest}
  class={["dusk-middle-ellipsis", className]}>{displayText}</svelte:element
>
