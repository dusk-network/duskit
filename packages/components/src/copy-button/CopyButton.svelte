<svelte:options immutable={true} />

<script>
  /** @typedef {import("./CopyButton").CopyButtonProps} CopyButtonProps */

  import { mdiCheck, mdiContentCopy } from "@mdi/js";
  import { makeClassName } from "@duskit/string";
  import { onDestroy } from "svelte";

  import notifyCopyError from "../__shared__/notifyCopyError";
  import { Button } from "../..";

  /** @type {CopyButtonProps["className"]} */
  export let className = undefined;

  /** @type {CopyButtonProps["copiedLabel"]} */
  export let copiedLabel = "Copied";

  /** @type {CopyButtonProps["label"]} */
  export let label = undefined;

  /** @type {CopyButtonProps["name"]} */
  export let name;

  /** @type {CopyButtonProps["onCopy"]} */
  export let onCopy = undefined;

  /** @type {CopyButtonProps["rawValue"]} */
  export let rawValue;

  /** @type {CopyButtonProps["variant"]} */
  export let variant = "tertiary";

  const COPIED_DURATION = 1500;

  /**
   * The value last copied, while the button says so: a newer `rawValue`
   * shows the copy icon again.
   *
   * @type {string | undefined}
   */
  let copiedValue;

  /** @type {number | undefined} */
  let timeoutId;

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

  $: copied = copiedValue !== undefined && copiedValue === rawValue;
</script>

<Button
  {...$$restProps}
  aria-label={`Copy ${name}`}
  className={makeClassName(["dusk-copy-button", className])}
  icon={{ path: copied ? mdiCheck : mdiContentCopy }}
  on:click={copy}
  text={label && copied ? copiedLabel : label}
  {variant}
/>
<span aria-live="polite" class="sr-only">{copied ? copiedLabel : ""}</span>
