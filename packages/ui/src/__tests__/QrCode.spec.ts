import { afterAll, afterEach, describe, expect, it, vi } from "vitest";

import { QrCode } from "../index.js";
import { getAsHTMLElement } from "../test-helpers/index.js";

import { mount } from "./helpers.svelte.js";

const toDataURL = vi.hoisted(() => vi.fn().mockResolvedValue("fake-data-url"));

vi.mock("qrcode", () => ({ toDataURL }));

describe("QrCode", () => {
  vi.useFakeTimers();

  const baseProps = {
    altText: "some alt text",
    bgColor: "#eee",
    qrColor: "#8f0000",
    size: 500,
    value: "some text",
  };

  /** `getRootElement` gives the underlying `Suspense` component. */
  function mountQrCode(props = {}) {
    const result = mount(QrCode, props);
    const element: HTMLElement = (result.root as any).getRootElement();

    return {
      ...result,
      element,
      /** The image's `alt`, `src`, `height` and `width` once generated. */
      async getImage() {
        await vi.runAllTimersAsync();

        const img = getAsHTMLElement(element, ".dusk-qr-code__image");

        return ["alt", "src", "height", "width"].map((name) =>
          img.getAttribute(name),
        );
      },
    };
  }

  afterEach(async () => {
    await vi.runAllTimersAsync();
    toDataURL.mockClear();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render the `QrCode` component and update it when any of the QR code related props change", async () => {
    const { element, getImage, rerender } = mountQrCode(baseProps);

    // Loading state
    expect(element).toHaveClass("dusk-qr-code", "dusk-suspense--gap--medium");
    expect(element.querySelector(".dusk-throbber")).not.toBeNull();
    expect(element.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(await getImage()).toStrictEqual([
      "some alt text",
      "fake-data-url",
      "500",
      "500",
    ]);
    expect(element).toMatchSnapshot();
    expect(element.querySelector(".dusk-throbber")).toBeNull();
    expect(toDataURL).toHaveBeenCalledExactlyOnceWith("some text", {
      color: { dark: "#8f0000", light: "#eee" },
      width: 500,
    });

    toDataURL.mockResolvedValueOnce("new-data-url");

    await rerender({
      altText: undefined,
      bgColor: "#f00",
      className: "new-class",
      qrColor: "#00f",
      size: 300,
      value: "new-value",
    });

    expect(await getImage()).toStrictEqual([
      "QR Code",
      "new-data-url",
      "300",
      "300",
    ]);
    expect(element).toHaveClass("new-class");
    expect(toDataURL).toHaveBeenCalledTimes(2);
    expect(toDataURL).toHaveBeenLastCalledWith("new-value", {
      color: { dark: "#00f", light: "#f00" },
      width: 300,
    });
  });

  it("should use default values for QR code related props", async () => {
    const defaults = ["QR Code", "fake-data-url", "200", "200"];
    const defaultOptions = {
      color: { dark: "#101", light: "#fff" },
      width: 200,
    };
    const { getImage, rerender } = mountQrCode();

    expect(await getImage()).toStrictEqual(defaults);
    expect(toDataURL).toHaveBeenCalledExactlyOnceWith("", defaultOptions);

    // Switch from all props set to all `undefined`s
    await rerender(baseProps);
    await vi.runAllTimersAsync();
    await rerender(
      Object.fromEntries(Object.keys(baseProps).map((key) => [key, undefined])),
    );

    expect(await getImage()).toStrictEqual(defaults);
    expect(toDataURL).toHaveBeenCalledTimes(3);
    expect(toDataURL).toHaveBeenLastCalledWith("", defaultOptions);
  });

  it("should pass additional class names, attributes and the `Suspense` props to the rendered element", () => {
    const { element } = mountQrCode({
      ...baseProps,
      className: "foo bar",
      "data-baz": "baz",
      gap: "large",
      pendingMessage: "creating QR code",
    });

    expect(element).toHaveClass(
      "dusk-suspense",
      "dusk-suspense--gap--large",
      "dusk-qr-code",
      "foo",
      "bar",
    );
    expect(element).toHaveAttribute("data-baz", "baz");
    expect(
      element.querySelector(".dusk-suspense__pending-message"),
    ).toHaveTextContent("creating QR code");
  });

  it.each([
    ["the QR code creation fails", () => Promise.reject("some error message")],
    ["no data URL is generated", () => Promise.resolve(" ")],
  ])(
    "should call `onerror` and show the `Suspense`'s error when %s",
    async (_, implementation) => {
      toDataURL.mockImplementationOnce(implementation);

      const onerror = vi.fn();
      const { element } = mountQrCode({ ...baseProps, onerror });

      await vi.runAllTimersAsync();

      const banner = getAsHTMLElement(element, ".dusk-banner");
      const [message] = onerror.mock.lastCall!;

      expect(onerror).toHaveBeenCalledTimes(1);
      expect(banner).toHaveClass("dusk-banner--variant--error");
      expect(
        getAsHTMLElement(banner, ".dusk-error-details__summary"),
      ).toHaveTextContent("Unable to generate QR code");
      expect(
        getAsHTMLElement(banner, ".dusk-error-details__error"),
      ).toHaveTextContent(message);
    },
  );
});
