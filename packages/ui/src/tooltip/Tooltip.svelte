<script lang="ts">
  import {
    computePosition,
    flip,
    inline,
    arrow as setArrow,
    offset as setOffset,
    shift,
    type Placement,
  } from "@floating-ui/dom";
  import { onMount, untrack } from "svelte";
  import { on } from "svelte/events";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps } from "../__shared__/types.js";

  import "./Tooltip.css";

  type ValidTarget = HTMLElement | SVGElement;

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "aria-hidden" | "id" | "role"
  > {
    /** Default delay in ms before hiding the tooltip. */
    defaultDelayHide?: number;
    /** Default delay in ms before showing the tooltip. */
    defaultDelayShow?: number;
    /** Default offset from the target element. */
    defaultOffset?: number;
    /** Preferred default placement. */
    defaultPlace?: Placement;
    /** ID of the tooltip element. */
    id: string;
  }

  let {
    className,
    defaultDelayHide,
    defaultDelayShow,
    defaultOffset,
    defaultPlace,
    id,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;
  let tipElement: HTMLSpanElement;

  export const getRootElement = () => rootElement;

  const DEFAULT_DELAY_HIDE = 0;
  const DEFAULT_DELAY_SHOW = 500;
  const DEFAULT_OFFSET = 10;
  const DEFAULT_PLACE: Placement = "top";

  const validPlacements = ["top", "right", "bottom", "left"].flatMap((side) => [
    side,
    `${side}-start`,
    `${side}-end`,
  ]);

  const isValidTarget = (target: EventTarget | null): target is ValidTarget =>
    target instanceof HTMLElement || target instanceof SVGElement;

  function parseNumber(
    value: string | undefined,
    defaultValue: number | undefined,
    fallback: number,
  ) {
    const n = parseInt(value ?? "", 10);

    return Number.isNaN(n) ? (defaultValue ?? fallback) : n;
  }

  /**
   * Tracks the current active trigger to handle async race conditions.
   * See `handleTooltipShow` function.
   */
  let activeTargetNode: ValidTarget | null = null;
  let describedTarget: Element | null = null;
  let destroyed = false;
  let timeoutID = 0;
  let intersectionObserver: IntersectionObserver | null = null;
  let mutationObserver: MutationObserver | null = null;
  let tooltip = $state.raw({
    place: untrack(() => defaultPlace ?? DEFAULT_PLACE),
    text: "",
    visible: false,
    x: 0,
    y: 0,
  });

  function clearDescribedBy(targetNode: Element | null) {
    if (targetNode?.getAttribute("aria-describedby") === id) {
      targetNode.removeAttribute("aria-describedby");
    }
    if (describedTarget === targetNode) {
      describedTarget = null;
    }
  }

  function hide(targetNode: Element) {
    clearDescribedBy(targetNode);
    tooltip = { ...tooltip, text: "", visible: false };
  }

  function teardown(targetNode: Element) {
    clearTimeout(timeoutID);
    timeoutID = 0;
    intersectionObserver?.disconnect();
    mutationObserver?.disconnect();
    hide(targetNode);
    activeTargetNode = null;
  }

  function handleBodyClick(event: MouseEvent) {
    if (
      isValidTarget(event.target) &&
      activeTargetNode?.contains(event.target)
    ) {
      teardown(activeTargetNode);
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      handleTooltipHide(event);
    }
  }

  function handleTooltipHide(event: Event) {
    const targetNode = event.target;

    if (!isValidTarget(targetNode) || targetNode.dataset.tooltipId !== id) {
      return;
    }

    const delayHide = parseNumber(
      targetNode.dataset.tooltipDelayHide,
      defaultDelayHide,
      DEFAULT_DELAY_HIDE,
    );

    clearTimeout(timeoutID);
    timeoutID = 0;
    intersectionObserver?.unobserve(targetNode);
    mutationObserver?.disconnect();
    activeTargetNode = null;

    if (delayHide) {
      timeoutID = window.setTimeout(() => {
        timeoutID = 0;
        hide(targetNode);
      }, delayHide);
    } else {
      hide(targetNode);
    }
  }

  async function handleTooltipShow(event: Event) {
    const targetNode = event.target;

    if (!isValidTarget(targetNode)) {
      return;
    }

    const {
      tooltipDelayShow,
      tooltipDisabled,
      tooltipId,
      tooltipOffset,
      tooltipPlace = "",
      tooltipText = "",
    } = targetNode.dataset;

    if (tooltipId !== id || tooltipDisabled === "true") {
      return;
    }

    activeTargetNode = targetNode;
    clearTimeout(timeoutID);
    timeoutID = 0;
    tooltip = { ...tooltip, text: tooltipText };
    intersectionObserver?.observe(targetNode);
    mutationObserver?.observe(targetNode, {
      attributeFilter: ["data-tooltip-disabled", "data-tooltip-text"],
      attributes: true,
    });

    const {
      middlewareData: { arrow },
      placement: place,
      x,
      y,
    } = await computePosition(targetNode, rootElement, {
      middleware: [
        setOffset({
          mainAxis: parseNumber(tooltipOffset, defaultOffset, DEFAULT_OFFSET),
        }),
        inline(),
        flip({ fallbackAxisSideDirection: "start" }),
        shift(),
        setArrow({ element: tipElement, padding: 8 }),
      ],
      placement: validPlacements.includes(tooltipPlace)
        ? (tooltipPlace as Placement)
        : (defaultPlace ?? DEFAULT_PLACE),
      strategy: "fixed",
    });

    // Abort if unmounted or if the target changed/cleared during async positioning.
    if (destroyed || activeTargetNode !== targetNode) {
      return;
    }

    const show = () => {
      document
        .querySelector(`[aria-describedby="${id}"]`)
        ?.removeAttribute("aria-describedby");
      targetNode.setAttribute("aria-describedby", id);
      describedTarget = targetNode;
      tooltip = { ...tooltip, place, visible: true, x, y };
    };
    const delayShow = parseNumber(
      tooltipDelayShow,
      defaultDelayShow,
      DEFAULT_DELAY_SHOW,
    );

    tipElement.style.left = arrow?.x === undefined ? "" : `${arrow.x}px`;
    tipElement.style.top = arrow?.y === undefined ? "" : `${arrow.y}px`;

    if (delayShow) {
      timeoutID = window.setTimeout(() => {
        timeoutID = 0;
        if (
          !destroyed &&
          activeTargetNode === targetNode &&
          targetNode.isConnected
        ) {
          show();
        }
      }, delayShow);
    } else {
      show();
    }
  }

  onMount(() => {
    intersectionObserver = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio <= 0 || !entry.target.isConnected) {
        teardown(entry.target);
      }
    });

    mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach(({ target }) => {
        // The "if" is for the type checker as we already
        // know we have a valid target here
        // istanbul ignore next
        if (!isValidTarget(target)) {
          return;
        }

        const { tooltipDisabled, tooltipText = "" } = target.dataset;

        if (!target.isConnected || tooltipDisabled === "true") {
          teardown(target);
        } else {
          tooltip = { ...tooltip, text: tooltipText };
        }
      });
    });

    const listeners = (
      [
        ["click", handleBodyClick],
        ["focusin", handleTooltipShow],
        ["focusout", handleTooltipHide],
        ["keydown", handleKeydown],
        ["mouseenter", handleTooltipShow],
        ["mouseleave", handleTooltipHide],
      ] as const
    ).map(([type, handler]) =>
      on(document.body, type, handler as EventListener, { capture: true }),
    );

    return () => {
      destroyed = true;
      listeners.forEach((off) => off());
      if (timeoutID) {
        clearTimeout(timeoutID);
        timeoutID = 0;
      }
      clearDescribedBy(describedTarget);
      activeTargetNode = null;
      intersectionObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  });
</script>

<div
  {...rest}
  bind:this={rootElement}
  aria-hidden={!tooltip.visible}
  class={["dusk-tooltip", `dusk-tooltip--place--${tooltip.place}`, className]}
  data-side={tooltip.place.split("-")[0]}
  {id}
  role="tooltip"
  style:left={`${tooltip.x}px`}
  style:top={`${tooltip.y}px`}
>
  {tooltip.text}<span
    bind:this={tipElement}
    aria-hidden="true"
    class="dusk-tooltip__tip"
  ></span>
</div>
