<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";
  import {
    outsideClick,
    type OutsideClickEvent,
  } from "../svelte-actions/index.js";

  import "./Drawer.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLElement>,
    "aria-hidden" | "children" | "inert" | "oncancel" | "onclose"
  > {
    /** Receives whether the content should be rendered. */
    children?: Snippet<[boolean]>;
    from: "left" | "right" | "top" | "bottom";
    /** Called when Escape is pressed while the drawer is open. */
    oncancel?: (details: { originalEvent: KeyboardEvent }) => void;
    onclose?: () => void;
    onclosing?: () => void;
    onopen?: () => void;
    onopening?: () => void;
    onoutsideclick?: (event: OutsideClickEvent<HTMLElement>) => void;
    open: boolean;
    size?: "default" | "full" | "large" | "small";
  }

  let {
    children,
    className,
    from,
    oncancel,
    onclose,
    onclosing,
    onopen,
    onopening,
    open,
    size = "default",
    ...rest
  }: Props = $props();

  let rootElement: HTMLElement;

  export const getRootElement = () => rootElement;

  let currentAnimation: Animation | null = null;
  let areEventsEnabled = $state(untrack(() => open));
  let isContentVisible = $state(untrack(() => open));

  function getKeyFrames(isOpening: boolean): Keyframe[] {
    const axis = from === "left" || from === "right" ? "X" : "Y";
    const hasNegativeStart = from === "left" || from === "top";
    const currentTransform = window.getComputedStyle(rootElement).transform;
    const closedTransform = `translate${axis}(${hasNegativeStart ? "-" : ""}100%)`;
    const startTransform =
      currentTransform !== "none" ? currentTransform : closedTransform;
    const targetTransform = isOpening ? `translate${axis}(0)` : closedTransform;

    return [{ transform: startTransform }, { transform: targetTransform }];
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (open && event.key === "Escape") {
      // We must prevent the native default behavior of the escape key
      event.preventDefault();

      // We notify the consumer with the original event as the payload so
      // that it can handle the `Drawer` state gracefully.
      oncancel?.({ originalEvent: event });
    }
  }

  async function handleOpenChange(isOpen: boolean) {
    if (!rootElement) {
      return;
    }

    areEventsEnabled = false;

    if (isOpen) {
      isContentVisible = true;
      onopening?.();
    } else {
      onclosing?.();
    }

    if (!(await runAnimation(isOpen))) {
      return;
    }

    if (isOpen) {
      areEventsEnabled = true;
      onopen?.();
    } else {
      isContentVisible = false;
      onclose?.();
    }
  }

  async function runAnimation(isOpening: boolean): Promise<boolean> {
    const keyframes = getKeyFrames(isOpening);

    currentAnimation?.cancel();

    currentAnimation = rootElement.animate(keyframes, {
      duration: 400,
      easing: "ease-in-out",
    });

    try {
      await currentAnimation.finished;
      currentAnimation = null;
      return true;
    } catch {
      return false;
    }
  }

  $effect.pre(() => {
    const isOpen = open;

    untrack(() => handleOpenChange(isOpen));
  });
</script>

<svelte:window onkeydown={handleKeyDown} />

<aside
  bind:this={rootElement}
  use:outsideClick={{ enabled: open }}
  {...rest}
  aria-hidden={!open}
  class={[
    "dusk-drawer",
    `dusk-drawer--from--${from}`,
    `dusk-drawer--size--${size}`,
    open && "dusk-drawer--open",
    areEventsEnabled && "dusk-drawer--events-enabled",
    className,
  ]}
  inert={!open}
>
  {@render children?.(isContentVisible)}
</aside>
