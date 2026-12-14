<script lang="ts">
  import {
    mdiAlertCircleOutline,
    mdiAlertDecagramOutline,
    mdiAlertOutline,
    mdiCheckDecagramOutline,
  } from "@mdi/js";
  import type { Snippet } from "svelte";
  import type { AriaRole, HTMLAttributes } from "svelte/elements";

  import { getUniqueId } from "../__shared__/getUniqueId.js";
  import type { ElementProps, StatusType } from "../__shared__/types.js";
  import Icon from "../icon/Icon.svelte";

  import "./Banner.css";

  interface Props extends ElementProps<
    HTMLAttributes<HTMLDivElement>,
    "aria-labelledby" | "title"
  > {
    children?: Snippet;
    role?: AriaRole;
    title: string;
    variant: StatusType;
  }

  let { children, className, role, title, variant, ...rest }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  const titleId = getUniqueId("dusk-banner-title");

  const iconPaths: Record<string, string | undefined> = {
    error: mdiAlertDecagramOutline,
    success: mdiCheckDecagramOutline,
    warning: mdiAlertOutline,
  };
</script>

<div
  bind:this={rootElement}
  {...rest}
  aria-labelledby={title ? titleId : undefined}
  class={[
    "dusk-banner",
    `dusk-banner--variant--${variant}`,
    !title && "dusk-banner--no-title",
    className,
  ]}
  role={role ??
    (variant === "error" || variant === "warning" ? "alert" : "status")}
>
  <Icon
    path={iconPaths[variant] ?? mdiAlertCircleOutline}
    size="large"
    className="dusk-banner__icon"
  />
  <div class="dusk-banner__content">
    {#if title}
      <strong class="dusk-banner__title" id={titleId}>{title}</strong>
    {/if}
    {#if children}
      {@render children()}
    {:else}
      <p>No banner content provided.</p>
    {/if}
  </div>
</div>
