<script lang="ts" module>
  export type NotificationPanelCloseDetails = {
    originalEvent: KeyboardEvent | MouseEvent | PointerEvent;
    reason: "cancel" | "closebutton" | "outsideclick";
  };
</script>

<script lang="ts">
  import { mdiClose } from "@mdi/js";
  import type { ComponentProps } from "svelte";

  import {
    getNotificationContext,
    type NotificationStore,
  } from "../__shared__/notifications.js";
  import Drawer from "../drawer/Drawer.svelte";
  import NotificationFeed, {
    type NotificationFeedAction,
  } from "../notification-feed/NotificationFeed.svelte";

  import "./NotificationPanel.css";

  interface Props extends Omit<
    ComponentProps<typeof Drawer>,
    "children" | "from" | "oncancel" | "onoutsideclick" | "size"
  > {
    from?: "left" | "right";
    locale?: string;
    /** Called when Escape, the close button or an outside click ask to close. */
    oncloserequest?: (details: NotificationPanelCloseDetails) => void;
    store?: NotificationStore;
    tooltipId?: string;
  }

  let {
    className,
    from,
    locale,
    oncloserequest,
    open,
    store,
    tooltipId,
    ...rest
  }: Props = $props();

  let rootComponent: Drawer;

  export const getRootElement = () => rootComponent.getRootElement();

  const requestClose = (
    reason: NotificationPanelCloseDetails["reason"],
    originalEvent: NotificationPanelCloseDetails["originalEvent"],
  ) => oncloserequest?.({ originalEvent, reason });

  const panelActions: NotificationFeedAction[] = [
    {
      iconPath: mdiClose,
      label: "Close notification panel",
      onClick: (evt) => requestClose("closebutton", evt),
    },
  ];

  const notificationStore = $derived(store ?? getNotificationContext());
  const unreadCount = $derived(notificationStore.unreadCount);
</script>

<div
  aria-live="polite"
  class="dusk-notification-panel__announcer"
  role="status"
>
  {$unreadCount === 0
    ? "No unread notifications"
    : `You have ${$unreadCount} unread notifications`}
</div>

<Drawer
  bind:this={rootComponent}
  {...rest}
  className={["dusk-notification-panel", className]}
  from={from ?? "right"}
  oncancel={({ originalEvent }) => requestClose("cancel", originalEvent)}
  onoutsideclick={(evt) =>
    requestClose("outsideclick", evt.detail.originalEvent)}
  {open}
  size="large"
>
  {#snippet children(visible)}
    {#if visible}
      <NotificationFeed
        extraActions={panelActions}
        {locale}
        store={notificationStore}
        {tooltipId}
      />
    {/if}
  {/snippet}
</Drawer>
