<svelte:options immutable={true} />

<script>
  /** @typedef {import("./ErrorAlert").ErrorAlertProps} ErrorAlertProps */

  import { mdiCloseThick } from "@mdi/js";

  import { makeClassName } from "@duskit/string";

  import { ErrorDetails, Icon } from "../..";
  import "./ErrorAlert.css";

  /** @type {ErrorAlertProps["className"]} */
  export let className = undefined;

  /** @type {ErrorAlertProps["description"]} */
  export let description = "";

  /** @type {ErrorAlertProps["error"]} */
  export let error;

  /** @type {ErrorAlertProps["gap"]} */
  export let gap = "medium";

  /** @type {ErrorAlertProps["icon"]} */
  export let icon = mdiCloseThick;

  /** @type {ErrorAlertProps["summary"]} */
  export let summary;

  /** @type {HTMLDivElement} */
  let rootElement;

  export const getRootElement = () => rootElement;

  $: classes = makeClassName([
    "dusk-error-alert",
    `dusk-error-alert--gap--${gap}`,
    className,
  ]);
</script>

<div bind:this={rootElement} {...$$restProps} class={classes}>
  <Icon className="dusk-error-alert__icon" path={icon ?? mdiCloseThick} />
  {#if description}
    <div class="dusk-error-alert__text">
      <b class="dusk-error-alert__summary">{summary}</b>
      <p class="dusk-error-alert__description">{description}</p>
    </div>
    <ErrorDetails
      className="dusk-error-alert__error-details"
      {error}
      summary="Details"
    />
  {:else}
    <ErrorDetails
      className="dusk-error-alert__error-details"
      {error}
      {summary}
    />
  {/if}
</div>
