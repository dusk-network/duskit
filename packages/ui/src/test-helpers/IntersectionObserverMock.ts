const observersByElement = new WeakMap<
  Element,
  Set<IntersectionObserverMock>
>();

/** An `IntersectionObserver` whose entries are delivered on demand. */
export class IntersectionObserverMock implements IntersectionObserver {
  #callback: IntersectionObserverCallback;
  #observedElements = new Set<Element>();

  readonly root: Element | Document | null;
  readonly rootMargin: string;
  readonly scrollMargin: string;
  readonly thresholds: ReadonlyArray<number>;

  constructor(
    callback: IntersectionObserverCallback,
    options: IntersectionObserverInit = {},
  ) {
    const threshold = options.threshold ?? 0;

    this.#callback = callback;
    this.root = options.root ?? null;
    this.rootMargin = options.rootMargin ?? "0px 0px 0px 0px";
    this.scrollMargin = options.scrollMargin ?? "";
    this.thresholds = Array.isArray(threshold) ? threshold : [threshold];
  }

  disconnect() {
    [...this.#observedElements].forEach((element) => {
      this.unobserve(element);
    });
  }

  observe(element: Element) {
    const observers = observersByElement.get(element) ?? new Set();

    observersByElement.set(element, observers.add(this));
    this.#observedElements.add(element);
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  unobserve(element: Element) {
    const observers = observersByElement.get(element);

    if (observers) {
      observers.delete(this);

      if (observers.size === 0) {
        observersByElement.delete(element);
      }
    }

    this.#observedElements.delete(element);
  }

  /** Triggers all the observers registered for the given element. */
  static trigger(
    element: Element,
    data: Partial<IntersectionObserverEntry> = {},
  ) {
    const bounds = element.getBoundingClientRect();
    const entry = {
      boundingClientRect: bounds,
      intersectionRatio: 1,
      intersectionRect: bounds,
      isIntersecting: true,
      rootBounds: bounds,
      target: element,
      time: Date.now(),
      ...data,
    };

    observersByElement.get(element)?.forEach((observer) => {
      observer.#callback([entry], observer);
    });
  }
}
