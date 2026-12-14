<script lang="ts">
  import type { HTMLDetailsAttributes } from "svelte/elements";

  import { toDisplayText } from "../__shared__/toDisplayText.js";
  import type { ElementProps } from "../__shared__/types.js";

  import "./ErrorDetails.css";

  interface Props extends ElementProps<HTMLDetailsAttributes> {
    error: Error | null;
    summary: string;
  }

  let { className, error, summary, ...rest }: Props = $props();

  let rootElement: HTMLDetailsElement | null = $state(null);

  export const getRootElement = () => rootElement;
</script>

{#if error}
  <details
    bind:this={rootElement}
    {...rest}
    class={["dusk-error-details", className]}
  >
    <summary class="dusk-error-details__summary">
      {summary}
    </summary>
    <pre class="dusk-error-details__error">
			{toDisplayText(
        typeof error.message === "string"
          ? error.message
          : String(error.message ?? ""),
      )}
		</pre>
  </details>
{/if}
