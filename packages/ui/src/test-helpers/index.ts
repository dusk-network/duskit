import { render } from "@testing-library/svelte";
import { createRawSnippet, type Snippet } from "svelte";
import { get, writable, type Readable } from "svelte/store";

export { IntersectionObserverMock } from "./IntersectionObserverMock.js";

type Renderer = (
  component: Parameters<typeof render>[0],
  options?: { props?: Record<string, any>; [key: string]: any },
  renderOptions?: Parameters<typeof render>[2],
) => ReturnType<typeof render>;

/**
 * Utility function to force the type checker to see
 * the return value of `querySelector` as a HTMLElement
 * eliminating the possibility of a `null` value.
 * Use with caution, although your test will fail anyway
 * if you get a `null`.
 */
export const getAsHTMLElement = (
  container: Element,
  selector: string,
): HTMLElement => container.querySelector(selector) as HTMLElement;

/** A readable store whose value is set directly by the test. */
export function mockReadableStore<T>(initialValue: T): Readable<T> & {
  getMockedStoreValue(): T;
  setMockedStoreValue(value: T): void;
} {
  const store = writable(initialValue);

  return {
    getMockedStoreValue: () => get(store),
    setMockedStoreValue: store.set,
    subscribe: store.subscribe,
  };
}

/**
 * A snippet rendering the given markup, usable as a snippet prop.
 * The markup must have a single root element.
 */
export const htmlSnippet = (markup: string): Snippet<any[]> =>
  createRawSnippet(() => ({ render: () => markup }));

const htmlEscapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** A snippet rendering the given text in a `span`. */
export const textSnippet = (text: string) =>
  htmlSnippet(
    `<span>${text.replace(/[&<>"']/g, (ch) => htmlEscapes[ch])}</span>`,
  );

/** Creates a renderer passing the given text as the component's `children`. */
export const renderWithSlots =
  (slots: { default: string }): Renderer =>
  (component, options, renderOptions) =>
    render(
      component,
      {
        ...options,
        props: { ...options?.props, children: textSnippet(slots.default) },
      },
      renderOptions,
    );

export const renderWithSimpleContent = renderWithSlots({
  default: "some text",
});
