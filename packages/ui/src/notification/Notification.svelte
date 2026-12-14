<script lang="ts">
  import {
    mdiAlertCircleOutline,
    mdiAlertOutline,
    mdiCheckCircleOutline,
    mdiClose,
    mdiInformationOutline,
    mdiMessageTextOutline,
  } from "@mdi/js";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ElementProps, StatusType } from "../__shared__/types.js";
  import Button from "../button/Button.svelte";
  import Icon from "../icon/Icon.svelte";
  import ProgressBar from "../progress-bar/ProgressBar.svelte";
  import RelativeTime from "../relative-time/RelativeTime.svelte";

  import "./Notification.css";

  type CommonProps = ElementProps<HTMLAttributes<HTMLDivElement>, "role"> & {
    children?: Snippet;
    date: Date;
    dismissable: boolean;
    iconPath?: string;
    locale?: string;
    ondismiss?: () => void;
    text?: string;
    title?: string;
    tooltipId?: string;
    type: StatusType;
  };

  type Props = CommonProps &
    (
      | {
          decayProgress?: never;
          mode: "panel";
          onmarkasread?: () => void;
          read: boolean;
        }
      | {
          decayProgress: number;
          mode: "toast";
          onmarkasread?: never;
          read?: never;
        }
    );

  let {
    children,
    className,
    date,
    decayProgress,
    dismissable,
    iconPath,
    locale,
    mode,
    ondismiss,
    onmarkasread,
    read,
    text,
    title,
    tooltipId,
    type,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  // two days
  const RECENT_THRESHOLD_MS = 1000 * 60 * 60 * 24 * 2;

  const defaultIcons: Record<StatusType, string> = {
    error: mdiAlertCircleOutline,
    info: mdiInformationOutline,
    success: mdiCheckCircleOutline,
    warning: mdiAlertOutline,
  };

  const dateFormatter = $derived(
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  );
  const isRecent = $derived(Date.now() - date.getTime() < RECENT_THRESHOLD_MS);
  const role = $derived(
    mode === "toast"
      ? type === "error" || type === "warning"
        ? "alert"
        : "status"
      : undefined,
  );
</script>

<div
  bind:this={rootElement}
  {...rest}
  class={[
    "dusk-notification",
    `dusk-notification--mode--${mode}`,
    `dusk-notification--type--${type}`,
    mode === "panel" && !read && "dusk-notification--unread",
    className,
  ]}
  {role}
>
  <header class="dusk-notification__header">
    <strong class="dusk-notification__header-text">{title ?? ""}</strong>
    {#if mode === "panel" && !read}
      <Button
        aria-label="Mark as read"
        className="dusk-notification__btn-mark-as-read"
        data-tooltip-id={tooltipId}
        data-tooltip-text="Mark as read"
        icon={{ path: mdiMessageTextOutline }}
        onclick={() => onmarkasread?.()}
        size="small"
        variant="naked"
      />
    {/if}
    {#if dismissable}
      <Button
        aria-label="Dismiss"
        className="dusk-notification__btn-dismiss"
        data-tooltip-delay-show={mode === "toast" ? "200" : undefined}
        data-tooltip-id={tooltipId}
        data-tooltip-text="Dismiss"
        icon={{ path: mdiClose }}
        onclick={() => ondismiss?.()}
        size="small"
        variant="naked"
      />
    {/if}
  </header>
  <div class="dusk-notification__body">
    <Icon path={iconPath ?? defaultIcons[type]} size="large" />
    <div class="dusk-notification__content">
      {#if children}
        {@render children()}
      {:else}
        <p>{text ?? ""}</p>
      {/if}
    </div>
  </div>

  <footer class="dusk-notification__footer">
    {#if mode === "panel"}
      {#if !read}
        <strong>UNREAD</strong>
      {/if}
      {#if isRecent}
        <RelativeTime autoRefresh={true} {date} />
      {:else}
        <time datetime={date.toISOString()}>{dateFormatter.format(date)}</time>
      {/if}
    {:else}
      <ProgressBar direction="rtl" size="default" value={decayProgress} />
    {/if}
  </footer>
</div>
