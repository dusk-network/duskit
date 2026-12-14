<script lang="ts">
  import { onMount, setContext, untrack, type Snippet } from "svelte";

  import {
    NOTIFICATION_CONTEXT_KEY,
    NOTIFICATION_EVENT_KEY,
    NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
    NOTIFICATION_STORAGE_KEY,
  } from "../__shared__/constants.js";
  import {
    createNotificationStore,
    type NotificationItem,
  } from "../__shared__/notifications.js";
  import {
    notifier,
    type NotificationEventMap,
  } from "../__shared__/notifier.js";
  import { createPersistedStore } from "../svelte-stores/index.js";

  interface Props {
    children?: Snippet;
    initialNamespace?: string;
  }

  let { children, initialNamespace }: Props = $props();

  // Resolved once during initialization to serve as a persistent fallback
  const baseNamespace = untrack(
    () => initialNamespace ?? NOTIFICATION_STORAGE_KEY,
  );

  const dateReviver = (key: string, value: any) =>
    key === "date" && typeof value === "string" ? new Date(value) : value;

  const rawStore = createPersistedStore<NotificationItem[]>(baseNamespace, [], {
    reviver: dateReviver,
  });

  const store = createNotificationStore(rawStore, (name, config) =>
    rawStore.rebind(name, config),
  );

  setContext(NOTIFICATION_CONTEXT_KEY, store);

  const handleNotification = (
    event: NotificationEventMap["@duskit:notify"],
  ) => {
    store.add(event.detail);
  };

  /** Handles the namespace change event dispatched by the notifier. */
  const handleNamespaceChange = (
    event: NotificationEventMap["@duskit:notificationnamespacechange"],
  ) => {
    const { namespace: newNamespace, options } = event.detail;

    // An empty string triggers a fallback to the base namespace.
    store.changeNamespace(newNamespace || baseNamespace, options);
  };

  onMount(() => {
    notifier.addEventListener(NOTIFICATION_EVENT_KEY, handleNotification);
    notifier.addEventListener(
      NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
      handleNamespaceChange,
    );

    return () => {
      notifier.removeEventListener(NOTIFICATION_EVENT_KEY, handleNotification);
      notifier.removeEventListener(
        NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
        handleNamespaceChange,
      );
    };
  });
</script>

{@render children?.()}
