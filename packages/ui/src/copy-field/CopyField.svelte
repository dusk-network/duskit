<script lang="ts">
  import { mdiContentCopy } from "@mdi/js";
  import type { HTMLAttributes } from "svelte/elements";

  import { notifier, notifyCopyError } from "../__shared__/notifier.js";
  import type { ElementProps } from "../__shared__/types.js";
  import Button from "../button/Button.svelte";
  import Textbox from "../textbox/Textbox.svelte";

  import "./CopyField.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLDivElement>> {
    disabled?: boolean;
    displayValue: string;
    name: string;
    rawValue: string;
    tooltipId?: string;
  }

  let {
    className,
    disabled = false,
    displayValue,
    name,
    rawValue,
    tooltipId = "main-tooltip",
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  function copyToClipboard() {
    navigator.clipboard
      .writeText(rawValue)
      .then(() => {
        notifier.toast({
          dismissable: false,
          iconPath: mdiContentCopy,
          text: `${name} copied to clipboard`,
          timeout: 2000,
          title: "Success",
          type: "success",
        });
      })
      .catch(notifyCopyError);
  }
</script>

<div
  bind:this={rootElement}
  {...rest}
  class={[
    "dusk-copy-field",
    disabled && "dusk-copy-field--disabled",
    className,
  ]}
>
  <Textbox
    className="dusk-copy-field__content"
    value={displayValue}
    type="text"
    readonly
  />
  <Button
    aria-label="Copy Address"
    className="dusk-copy-field__button"
    data-tooltip-id={tooltipId}
    data-tooltip-text="Copy to clipboard"
    icon={{ path: mdiContentCopy }}
    onclick={copyToClipboard}
    variant="secondary"
    {disabled}
  />
</div>
