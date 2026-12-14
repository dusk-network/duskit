<script lang="ts">
  import { mdiCheck, mdiContentCopy } from "@mdi/js";
  import { onDestroy } from "svelte";

  import { notifyCopyError } from "../__shared__/notifier.js";
  import Button, { type ButtonProps } from "../button/Button.svelte";

  interface Props extends Omit<
    ButtonProps,
    "aria-label" | "icon" | "onclick" | "pressed" | "text" | "type"
  > {
    /** Shown in place of `label`, and announced, for a moment after copying. */
    copiedLabel?: string;
    /** A word shown beside the icon. Without one, the button is the icon alone. */
    label?: string;
    /** What it copies, as in "Copy transaction ID": the button's name. */
    name: string;
    /** Called after `rawValue` is on the clipboard. */
    onCopy?: () => void;
    rawValue: string;
  }

  let {
    className,
    copiedLabel = "Copied",
    label,
    name,
    onCopy,
    rawValue,
    variant = "tertiary",
    ...rest
  }: Props = $props();

  const COPIED_DURATION = 1500;

  /**
   * The value last copied, while the button says so: a newer `rawValue`
   * shows the copy icon again.
   */
  let copiedValue: string | undefined = $state();
  let timeoutId: number | undefined;

  const copied = $derived(
    copiedValue !== undefined && copiedValue === rawValue,
  );

  function copy() {
    const value = rawValue;

    navigator.clipboard.writeText(value).then(() => {
      copiedValue = value;
      clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        copiedValue = undefined;
      }, COPIED_DURATION);
      onCopy?.();
    }, notifyCopyError);
  }

  onDestroy(() => clearTimeout(timeoutId));
</script>

<Button
  {...rest}
  aria-label={`Copy ${name}`}
  className={["dusk-copy-button", className]}
  icon={{ path: copied ? mdiCheck : mdiContentCopy }}
  onclick={copy}
  text={label && copied ? copiedLabel : label}
  {variant}
/>
<span aria-live="polite" class="sr-only">{copied ? copiedLabel : ""}</span>
