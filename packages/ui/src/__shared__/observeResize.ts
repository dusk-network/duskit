/**
 * Called when the observed element is resized.
 *
 * @param entry - The corresponding `ResizeObserverEntry`.
 */
export type ObserveResizeCallback = (entry: ResizeObserverEntry) => void;

const callbacks = new WeakMap<Element, Set<ObserveResizeCallback>>();

const noop = () => {};

let observer: ResizeObserver | null = null;

let activeSubscribers = 0;

/**
 * Observes resize events for a DOM element.
 *
 * Uses a shared `ResizeObserver` instance internally and is safe to call in SSR
 * environments.
 *
 * @remarks
 * Observations always use the default `"content-box"` sizing model.
 * This provides consistent behavior across the application, matches
 * the most common resize-observation use case, and avoids the need
 * for separate observer instances for different box models.
 *
 * @param element - The element to observe.
 * @param callback - Invoked whenever the element is resized.
 * @returns The unsubscribe function for the registered observer.
 */
export function observeResize(
  element: Element,
  callback: ObserveResizeCallback,
): () => void {
  if (typeof window === "undefined") {
    return noop;
  }

  if (!observer) {
    observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cbs = callbacks.get(entry.target);

        if (cbs) {
          for (const cb of cbs) {
            cb(entry);
          }
        }
      }
    });
  }

  let elementCallbacks = callbacks.get(element);

  if (!elementCallbacks) {
    elementCallbacks = new Set();
    callbacks.set(element, elementCallbacks);
    observer.observe(element);
  }

  elementCallbacks.add(callback);
  activeSubscribers++;

  return () => {
    const currentCallbacks = callbacks.get(element);

    if (!currentCallbacks || !currentCallbacks.has(callback)) {
      return;
    }

    currentCallbacks.delete(callback);
    activeSubscribers--;

    if (currentCallbacks.size === 0) {
      observer?.unobserve(element);
      callbacks.delete(element);
    }

    if (activeSubscribers === 0) {
      observer?.disconnect();
      observer = null;
    }
  };
}
