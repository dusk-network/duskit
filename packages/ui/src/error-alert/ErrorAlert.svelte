<script lang="ts">
  import { mdiCloseThick } from "@mdi/js";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps, GapSize } from "../__shared__/types.js";
  import ErrorDetails from "../error-details/ErrorDetails.svelte";
  import Icon from "../icon/Icon.svelte";

  import "./ErrorAlert.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLDivElement>> {
    description?: string;
    error: Error;
    gap?: GapSize;
    icon?: string;
    summary: string;
  }

  let {
    className,
    description = "",
    error,
    gap = "medium",
    icon = mdiCloseThick,
    summary,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;
</script>

<div
  bind:this={rootElement}
  {...rest}
  class={["dusk-error-alert", `dusk-error-alert--gap--${gap}`, className]}
>
  <Icon className="dusk-error-alert__icon" path={icon ?? mdiCloseThick} />
  {#if description}
    <div class="dusk-error-alert__text">
      <b class="dusk-error-alert__summary">{summary}</b>
      <p class="dusk-error-alert__description">{description}</p>
    </div>
  {/if}
  <ErrorDetails
    className="dusk-error-alert__error-details"
    {error}
    summary={description ? "Details" : summary}
  />
</div>
