import { mdiAbTesting, mdiFolderOutline } from "@mdi/js";
import { render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, expect, it, vi } from "vitest";

import { notifier } from "../__shared__/notifier.js";
import type { AnyComponent } from "../__shared__/types.js";

type Props = Record<string, any>;

/** Renders the component in the document body, exposing its root element. */
export function mount(
  component: AnyComponent,
  props: Props = {},
  context?: Map<unknown, unknown>,
) {
  const result = render(component, { context, props, target: document.body });

  return { ...result, root: result.component.getRootElement() as HTMLElement };
}

/**
 * A snippet for the snippet props receiving a parameter: it renders a
 * `span` whose text follows the given format of the parameter's value.
 */
export const reactiveSnippet = <T>(format: (value: T) => string) =>
  createRawSnippet<[T]>((value) => ({
    render: () => "<span></span>",
    setup(node) {
      $effect(() => {
        node.textContent = format(value());
      });
    },
  }));

/** The contract of every component forwarding its attributes to the root. */
export function itForwardsAttributes(
  component: AnyComponent,
  baseProps: Props,
  ...baseClasses: string[]
) {
  it("should pass additional class names and attributes to the rendered element", () => {
    const { root } = mount(component, {
      ...baseProps,
      className: "foo bar",
      "data-foo": "bar",
      id: "some-id",
    });

    expect(root).toHaveClass(...baseClasses, "foo", "bar");
    expect(root).toHaveAttribute("data-foo", "bar");
    expect(root).toHaveAttribute("id", "some-id");
  });
}

/**
 * The contract `Button` and `AnchorButton` share on variants, sizes,
 * icons and text, given the BEM block of their classes.
 */
export function itRendersIconAndText(
  component: AnyComponent,
  baseProps: Props,
  block: string,
  getElement: (root: any) => HTMLElement = (root) => root,
) {
  const mountElement = (props: Props = {}) => {
    const result = mount(component, { ...baseProps, ...props });

    return { ...result, element: getElement(result.root) };
  };
  const getText = (element: HTMLElement) =>
    element.querySelector(`.${block}__text`);
  const getIconPath = (element: HTMLElement) =>
    element.querySelector(`.${block}__icon > path`)?.getAttribute("d");

  it.each(["naked", "primary", "secondary", "tertiary"])(
    'should render the "%s" variant',
    (variant) => {
      expect(mountElement({ variant }).element).toHaveClass(
        block,
        `${block}--variant--${variant}`,
        `${block}--size--default`,
      );
    },
  );

  it.each(["default", "small"])(
    'should render the "%s" size, passing it to the underlying icon',
    (size) => {
      const { element, getByRole } = mountElement({
        icon: { path: mdiFolderOutline },
        size,
      });

      expect(element).toHaveClass(
        `${block}--variant--primary`,
        `${block}--size--${size}`,
      );
      expect(getByRole("graphics-symbol")).toHaveClass(
        `dusk-icon--size--${size}`,
      );
    },
  );

  it.each(["", undefined])("should render no text element for %o", (text) => {
    expect(getText(mountElement({ text }).element)).toBeNull();
  });

  it.each(["after", "before", undefined])(
    'should render an icon in "%s" position in respect to the text',
    (position) => {
      const { element } = mountElement({
        icon: { path: mdiFolderOutline, position },
      });
      const [first, last] = Array.from(element.children);
      const [icon, text] = position === "after" ? [last, first] : [first, last];

      expect(element.children).toHaveLength(2);
      expect(text).toBe(getText(element));
      expect(icon).toHaveClass("dusk-icon", `${block}__icon`);
      expect(getIconPath(element)).toBe(mdiFolderOutline);
      expect(element).toHaveClass("dusk-icon-button--labeled");
      expect(element).not.toHaveClass("dusk-icon-button");
    },
  );

  it.each(["after", "before", undefined])(
    'should render an icon only, ignoring its "%s" position',
    (position) => {
      const { element } = mountElement({
        icon: { path: mdiFolderOutline, position },
        text: "",
      });

      expect(element).toHaveClass("dusk-icon-button");
      expect(element).not.toHaveClass("dusk-icon-button--labeled");
      expect(getText(element)).toBeNull();
      expect(getIconPath(element)).toBe(mdiFolderOutline);
    },
  );

  it("should update the icon and the text in all conditional rendering branches", async () => {
    const { element, rerender } = mountElement();

    expect(element).toHaveTextContent(baseProps.text);
    expect(getIconPath(element)).toBeUndefined();

    for (const position of ["before", "after", undefined]) {
      await rerender({
        icon: { path: mdiFolderOutline, position },
        text: `Initial ${position}`,
      });

      expect(getText(element)).toHaveTextContent(`Initial ${position}`);
      expect(getIconPath(element)).toBe(mdiFolderOutline);

      await rerender({
        icon: { path: mdiAbTesting, position },
        text: `Updated ${position}`,
      });

      expect(getText(element)).toHaveTextContent(`Updated ${position}`);
      expect(getIconPath(element)).toBe(mdiAbTesting);
    }

    await rerender({ icon: undefined, text: "Text only" });

    expect(element).toHaveTextContent("Text only");
    expect(getIconPath(element)).toBeUndefined();
  });
}

/**
 * Replaces the clipboard's `writeText`, which jsdom doesn't provide, and
 * the notifier's `toast` with spies cleared after each test.
 */
export function spyOnClipboardAndToasts() {
  if (!("clipboard" in navigator)) {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => {} },
    });
  }

  const spies = {
    toast: vi.spyOn(notifier, "toast").mockImplementation(() => {}),
    writeText: vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined),
  };

  afterEach(() => {
    spies.toast.mockClear();
    spies.writeText.mockClear();
  });

  return spies;
}
