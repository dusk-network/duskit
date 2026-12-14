<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps, GapSize } from "../__shared__/types.js";

  export type SuspenseProps<R = any> = ElementProps<
    HTMLAttributes<HTMLElement>
  > & {
    as?: keyof HTMLElementTagNameMap;
    /** Rendered after the error, whether `errorContent` replaces it or not. */
    errorActions?: Snippet;
    /** Replaces the default error rendering. */
    errorContent?: Snippet<[Error]>;
    /** Rendered after the default error rendering. */
    errorExtraContent?: Snippet<[Error]>;
    errorMessage?: string;
    errorVariant?: "alert" | "banner" | "details";
    gap?: GapSize;
    /** Replaces the throbber and the pending message. */
    pendingContent?: Snippet;
    pendingMessage?: string;
    successContent?: Snippet<[R]>;
    waitFor: Promise<R>;
  };
</script>

<script lang="ts" generics="R = any">
  import Banner from "../banner/Banner.svelte";
  import { getErrorFrom } from "../error/index.js";
  import ErrorAlert from "../error-alert/ErrorAlert.svelte";
  import ErrorDetails from "../error-details/ErrorDetails.svelte";
  import Throbber from "../throbber/Throbber.svelte";

  import "./Suspense.css";

  const defaultErrorMessage = "Error";

  let {
    as = "div",
    className,
    errorActions,
    errorContent,
    errorExtraContent,
    errorMessage = defaultErrorMessage,
    errorVariant = "alert",
    gap = "medium",
    pendingContent,
    pendingMessage = "",
    successContent,
    waitFor,
    ...rest
  }: SuspenseProps<R> = $props();

  let rootElement: HTMLElement;

  export const getRootElement = () => rootElement;

  const summary = $derived(errorMessage ?? defaultErrorMessage);
</script>

<svelte:element
  this={as}
  bind:this={rootElement}
  {...rest}
  class={["dusk-suspense", `dusk-suspense--gap--${gap}`, className]}
>
  {#await waitFor}
    {#if pendingContent}
      {@render pendingContent()}
    {:else}
      <Throbber className="dusk-suspense__throbber" />
      <span class="dusk-suspense__pending-message">{pendingMessage}</span>
    {/if}
  {:then result}
    {@render successContent?.(result)}
  {:catch thrownError}
    {@const error = getErrorFrom(thrownError)}
    {#if errorContent}
      {@render errorContent(error)}
    {:else}
      {#if errorVariant === "banner"}
        <Banner title="" variant="error">
          <ErrorDetails className="dusk-suspense__error" {error} {summary} />
        </Banner>
      {:else if errorVariant === "alert"}
        <ErrorAlert className="dusk-suspense__error" {error} {gap} {summary} />
      {:else}
        <ErrorDetails className="dusk-suspense__error" {error} {summary} />
      {/if}
      {@render errorExtraContent?.(error)}
    {/if}
    {@render errorActions?.()}
  {/await}
</svelte:element>
