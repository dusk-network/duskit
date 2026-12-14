<script lang="ts" module>
  export interface NotificationFeedAction {
    disabled?: boolean;
    iconPath: string;
    label: string;
    onClick: (event: MouseEvent) => void;
  }
</script>

<script lang="ts">
  import { mdiMessageOffOutline, mdiMessageTextFastOutline } from "@mdi/js";
  import { flip } from "svelte/animate";
  import type { HTMLAttributes } from "svelte/elements";
  import { fade, fly } from "svelte/transition";

  import { DEFAULT_ANIM_DURATION } from "../__shared__/constants.js";
  import {
    getNotificationContext,
    type NotificationPanelItem,
    type NotificationStore,
  } from "../__shared__/notifications.js";
  import type { ElementProps } from "../__shared__/types.js";
  import Button from "../button/Button.svelte";
  import Notification from "../notification/Notification.svelte";

  import "./NotificationFeed.css";

  interface Props extends ElementProps<HTMLAttributes<HTMLDivElement>> {
    extraActions?: NotificationFeedAction[];
    locale?: string;
    store?: NotificationStore;
    tooltipId?: string;
  }

  let { className, extraActions, locale, store, tooltipId, ...rest }: Props =
    $props();

  let rootElement: HTMLDivElement;

  export const getRootElement = () => rootElement;

  const withoutId = ({ id, ...props }: NotificationPanelItem) => props;

  const notificationStore = $derived(store ?? getNotificationContext());
  const { panels, panelCount, unreadCount } = $derived(notificationStore);
  const hasNotifications = $derived($panelCount > 0);
  const actions = $derived<NotificationFeedAction[]>([
    {
      disabled: !hasNotifications,
      iconPath: mdiMessageOffOutline,
      label: "Clear all notifications",
      onClick: () => notificationStore.clearPanels(),
    },
    {
      disabled: !hasNotifications,
      iconPath: mdiMessageTextFastOutline,
      label: "Mark all as read",
      onClick: () => notificationStore.markAllAsRead(),
    },
  ]);
</script>

{#snippet actionButton(action: NotificationFeedAction, className?: string)}
  {@const disabled = action.disabled === true}
  <Button
    aria-label={action.label}
    {className}
    data-tooltip-disabled={disabled ? "true" : undefined}
    data-tooltip-id={tooltipId}
    data-tooltip-text={action.label}
    {disabled}
    icon={{ path: action.iconPath }}
    onclick={action.onClick}
    size="small"
    variant="secondary"
  />
{/snippet}

<div
  bind:this={rootElement}
  {...rest}
  class={["dusk-notification-feed", className]}
>
  <header class="dusk-notification-feed__header">
    {#if hasNotifications}
      <span class="dusk-notification-feed__header-text">
        Showing <strong>{$panelCount}</strong> notifications,
        <strong>{$unreadCount}</strong> unread.
      </span>
    {/if}
    {#each actions as action (action.label)}
      {@render actionButton(action, "dusk-notification-feed__header-button")}
    {/each}
    {#if Array.isArray(extraActions)}
      {#each extraActions as action (action.label)}
        {@render actionButton(action)}
      {/each}
    {/if}
  </header>
  {#if hasNotifications}
    <ul class="dusk-notification-feed__notification-list">
      {#each $panels as panel (panel.id)}
        <li
          animate:flip={{ duration: DEFAULT_ANIM_DURATION }}
          class="dusk-notification-feed__notification-list-item"
          in:fly|global={{ duration: DEFAULT_ANIM_DURATION, y: "-100%" }}
          out:fly|global={{ duration: DEFAULT_ANIM_DURATION, x: "100%" }}
        >
          <Notification
            className="dusk-notification-feed__notification"
            {...withoutId(panel)}
            {locale}
            ondismiss={() => notificationStore.remove(panel.id)}
            onmarkasread={() => notificationStore.markAsRead(panel.id)}
            {tooltipId}
          />
        </li>
      {/each}
    </ul>
  {:else}
    <div
      class="dusk-notification-feed__empty-state"
      in:fade={{
        delay: DEFAULT_ANIM_DURATION,
        duration: DEFAULT_ANIM_DURATION / 2,
      }}
    >
      <p>You have no notifications.</p>
    </div>
  {/if}
</div>
