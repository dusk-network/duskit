import type { ActionReturn } from "svelte/action";

export type OutsideClickEvent<T extends Element = Element> = CustomEvent<{
  originalEvent: MouseEvent | PointerEvent;
}> & {
  currentTarget: T;
};

export interface OutsideClickOptions {
  enabled: boolean;
}

/**
 * Dispatches a cancelable, bubbling `outsideclick` event on the element
 * when a click lands outside of it, while `options.enabled` is true.
 */
export function outsideClick<T extends Element = Element>(
  element: T,
  options: OutsideClickOptions,
): ActionReturn<
  OutsideClickOptions,
  { onoutsideclick?: (evt: OutsideClickEvent<T>) => void }
> & {
  destroy: () => void;
  update: (newOptions: OutsideClickOptions) => void;
} {
  // Tracks where the interaction originated to prevent false positives.
  let isPointerDownInside = false;

  const handlePointerDown = (event: Event) => {
    // We use `pointerdown` solely as a sensor to detect the start of the interaction.
    // This prevents a common UX bug known as "drag-out": if a user clicks inside
    // the element, let's say a drawer for example, drags the cursor outside (e.g.,
    // to select text), and releases the mouse button, the browser fires a `click`
    // event on the document.
    // If we only listened to `click`, the drawer would close unexpectedly
    // while the user was just trying to highlight text.
    isPointerDownInside = element && event.composedPath().includes(element);
  };

  const handleClick = (event: Event) => {
    if (
      element &&
      event.target instanceof Node &&
      !isPointerDownInside &&
      !event.composedPath().includes(element)
    ) {
      element.dispatchEvent(
        new CustomEvent("outsideclick", {
          bubbles: true,
          cancelable: true,
          detail: { originalEvent: event },
        }),
      );
    }

    // Reset the interaction state for the next sequence.
    isPointerDownInside = false;
  };

  const attach = () => {
    document.addEventListener("click", handleClick, true);
    document.addEventListener("pointerdown", handlePointerDown, true);
  };

  const detach = () => {
    // Reset the interaction state to prevent stale state bugs,
    // like orphaned synthetic clicks if the action is disabled and re-enabled.
    isPointerDownInside = false;
    document.removeEventListener("click", handleClick, true);
    document.removeEventListener("pointerdown", handlePointerDown, true);
  };

  if (options.enabled) {
    attach();
  }

  return {
    destroy: detach,
    update(newOptions) {
      if (newOptions.enabled) {
        attach();
      } else {
        detach();
      }
    },
  };
}
