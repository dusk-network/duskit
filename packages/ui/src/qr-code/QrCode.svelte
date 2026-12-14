<script lang="ts">
  import * as QRCode from "qrcode";

  import { getErrorFrom } from "../error/index.js";
  import Suspense, { type SuspenseProps } from "../suspense/Suspense.svelte";

  import "./QrCode.css";

  interface Props extends Omit<
    SuspenseProps<string>,
    | "as"
    | "errorMessage"
    | "errorVariant"
    | "onerror"
    | "successContent"
    | "waitFor"
  > {
    altText?: string;
    bgColor?: string;
    /** Called with the reason when the QR code can't be generated. */
    onerror?: (message: string) => void;
    qrColor?: string;
    size?: number;
    value?: string;
  }

  const defaultAltText = "QR Code";
  const defaultBgColor = "#fff";
  const defaultQrColor = "#101";
  const defaultSize = 200;

  let {
    altText,
    bgColor,
    className,
    onerror,
    qrColor,
    size,
    value,
    ...rest
  }: Props = $props();

  let rootElement: Suspense<string>;

  export const getRootElement = () => rootElement;

  const getDataUrl = (
    text: string,
    options: { bgColor: string; qrColor: string; size: number },
  ): Promise<string> =>
    QRCode.toDataURL(text, {
      color: {
        dark: options.qrColor,
        light: options.bgColor,
      },
      width: options.size,
    })
      .then((url) => {
        if (typeof url !== "string" || !url.trim()) {
          throw new Error("Unable to generate QR code");
        }

        return url;
      })
      .catch((failure) => {
        const error = getErrorFrom(failure);

        onerror?.(error.message);

        return Promise.reject(error);
      });

  const dataUrl = $derived(
    getDataUrl(value ?? "", {
      bgColor: bgColor ?? defaultBgColor,
      qrColor: qrColor ?? defaultQrColor,
      size: size ?? defaultSize,
    }),
  );
</script>

<Suspense
  bind:this={rootElement}
  {...rest}
  as="div"
  className={["dusk-qr-code", className]}
  errorMessage="Unable to generate QR code"
  errorVariant="banner"
  waitFor={dataUrl}
>
  {#snippet successContent(result)}
    <img
      alt={altText ?? defaultAltText}
      class="dusk-qr-code__image"
      height={size ?? defaultSize}
      src={result}
      width={size ?? defaultSize}
    />
  {/snippet}
</Suspense>
