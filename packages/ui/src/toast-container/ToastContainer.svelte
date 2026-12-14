<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { flip } from "svelte/animate";
  import type { HTMLAttributes } from "svelte/elements";
  import { fly } from "svelte/transition";

  import { DEFAULT_ANIM_DURATION } from "../__shared__/constants.js";
  import {
    getNotificationContext,
    type NotificationStore,
    type NotificationToastItem,
  } from "../__shared__/notifications.js";
  import type { ElementProps } from "../__shared__/types.js";
  import Notification from "../notification/Notification.svelte";

  import "./ToastContainer.css";

  type ToastState = {
    duration: number;
    elapsed: number;
    isExpired: boolean;
    isPaused: boolean;
    lastTick: number;
  };

  interface Props extends ElementProps<HTMLAttributes<HTMLUListElement>> {
    /** Physical viewport corner; left and right do not mirror in RTL. */
    placement?: "bottom-left" | "bottom-right" | "top-left" | "top-right";
    store?: NotificationStore;
    tooltipId?: string;
  }

  let { className, placement, store, tooltipId, ...rest }: Props = $props();

  let rootElement: HTMLUListElement;

  export const getRootElement = () => rootElement;

  const DEFAULT_TIMEOUT = 5000;

  let animationFrameId: number;
  let decayProgresses: Record<string, number> = $state.raw({});
  let isLoopRunning = false;
  let isMouseInside = false;

  const activeTouchPointers = new Set<number>();
  const timeMap = new Map<string, ToastState>();

  const getNotificationProps = ({
    id,
    timeout,
    ...props
  }: NotificationToastItem) => props;

  const isPaused = () => isMouseInside || activeTouchPointers.size > 0;

  /** Resumed toasts restart their clocks from now. */
  function syncPausedState() {
    const now = performance.now();

    for (const state of timeMap.values()) {
      state.isPaused = isPaused();

      if (!state.isPaused) {
        state.lastTick = now;
      }
    }
  }

  function handleMouse(event: PointerEvent, isInside: boolean) {
    if (event.pointerType === "mouse") {
      isMouseInside = isInside;
      syncPausedState();
    }
  }

  function handlePointerDown(event: PointerEvent) {
    if (event.pointerType === "touch") {
      activeTouchPointers.add(event.pointerId);
      syncPausedState();
    }
  }

  function handlePointerRelease(event: PointerEvent) {
    if (activeTouchPointers.delete(event.pointerId)) {
      syncPausedState();
    }
  }

  function setLoopRunning(isRunning: boolean) {
    isLoopRunning = isRunning;

    if (isRunning) {
      animationFrameId = requestAnimationFrame(loop);
    } else {
      cancelAnimationFrame(animationFrameId);
    }
  }

  /**
   * Browsers throttle or pause `requestAnimationFrame` in inactive tabs.
   * This stops the loop entirely when hidden to save CPU, and realigns
   * the internal clocks when visible to prevent mass deletion.
   */
  function handleVisibilityChange() {
    if (document.visibilityState === "hidden") {
      setLoopRunning(false);
    } else if (document.visibilityState === "visible" && timeMap.size > 0) {
      const now = performance.now();

      for (const state of timeMap.values()) {
        state.lastTick = now;
      }

      setLoopRunning(true);
    }
  }

  function loop(timestamp: number) {
    let needsUpdate = false;
    const nextProgresses = { ...decayProgresses };

    for (const [id, state] of timeMap.entries()) {
      if (state.isExpired) {
        continue;
      }

      if (!state.isPaused) {
        state.elapsed += timestamp - state.lastTick;
        needsUpdate = true;

        if (state.elapsed >= state.duration) {
          state.isExpired = true;
          notificationStore.remove(id);
          nextProgresses[id] = 100;
        } else {
          nextProgresses[id] = (state.elapsed / state.duration) * 100;
        }
      }

      state.lastTick = timestamp;
    }

    if (needsUpdate) {
      decayProgresses = nextProgresses;
    }

    if (isLoopRunning) {
      animationFrameId = requestAnimationFrame(loop);
    }
  }

  onMount(() => () => setLoopRunning(false));

  const notificationStore = $derived(store ?? getNotificationContext());
  const toasts = $derived(notificationStore.toasts);
  const effectivePlacement = $derived(placement ?? "top-right");
  const transitionOffset = $derived(
    effectivePlacement.endsWith("left") ? "-100%" : "100%",
  );

  /** Keeps a clock for each toast and the loop running while there are any. */
  function syncClocks(currentToasts: NotificationToastItem[]) {
    const currentIds = new Set(currentToasts.map((toast) => toast.id));

    for (const toast of currentToasts) {
      if (!timeMap.has(toast.id)) {
        timeMap.set(toast.id, {
          duration: toast.timeout ?? DEFAULT_TIMEOUT,
          elapsed: 0,
          isExpired: false,
          isPaused: isPaused(),
          lastTick: performance.now(),
        });
      }
    }

    for (const id of timeMap.keys()) {
      if (!currentIds.has(id)) {
        const { [id]: removed, ...remaining } = decayProgresses;

        timeMap.delete(id);
        decayProgresses = remaining;
      }
    }

    if (
      timeMap.size > 0 &&
      !isLoopRunning &&
      document.visibilityState === "visible"
    ) {
      setLoopRunning(true);
    } else if (timeMap.size === 0 && isLoopRunning) {
      setLoopRunning(false);
    }
  }

  $effect.pre(() => {
    const currentToasts = $toasts;

    untrack(() => syncClocks(currentToasts));
  });
</script>

<svelte:document onvisibilitychange={handleVisibilityChange} />
<svelte:window
  onpointercancel={handlePointerRelease}
  onpointerup={handlePointerRelease}
/>

<ul
  bind:this={rootElement}
  {...rest}
  class={[
    "dusk-toast-container",
    `dusk-toast-container--placement--${effectivePlacement}`,
    className,
  ]}
  onpointerdown={handlePointerDown}
  onpointerenter={(event) => handleMouse(event, true)}
  onpointerleave={(event) => handleMouse(event, false)}
>
  {#each $toasts as toast (toast.id)}
    <li
      animate:flip={{ duration: DEFAULT_ANIM_DURATION }}
      class="dusk-toast-container__item"
      in:fly|global={{ duration: DEFAULT_ANIM_DURATION, x: transitionOffset }}
      out:fly|global={{ duration: DEFAULT_ANIM_DURATION, x: transitionOffset }}
    >
      <Notification
        {...getNotificationProps(toast)}
        className="dusk-toast-container__toast"
        decayProgress={decayProgresses[toast.id] ?? 0}
        ondismiss={() => notificationStore.remove(toast.id)}
        {tooltipId}
      />
    </li>
  {/each}
</ul>
