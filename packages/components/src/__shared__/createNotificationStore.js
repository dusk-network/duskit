import { derived, get } from "svelte/store";
import { randomUUID } from "@duskit/string";

/** @typedef {import("./notifications").NotificationItem} NotificationItem */

/**
 * Keeps the first item for each id, newest first.
 *
 * @param {NotificationItem[]} items
 * @returns {NotificationItem[]}
 */
function normalize(items) {
  const ids = new Set();

  return items
    .filter(({ id }) => !ids.has(id) && ids.add(id))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

/**
 * @param {NotificationItem[]} current
 * @param {NotificationItem[]} incoming
 */
const defaultMerger = (current, incoming) =>
  normalize(incoming.concat(current));

/** @type {import("./notifications").createNotificationStore} */
function createNotificationStore(store, transitionStrategy) {
  const panels = derived(store, ($store) =>
    $store.filter((item) => item.mode === "panel"),
  );
  const toasts = derived(store, ($store) =>
    $store.filter((item) => item.mode === "toast"),
  );
  const panelCount = derived(panels, ($panels) => $panels.length);
  const unreadCount = derived(
    panels,
    ($panels) => $panels.filter(({ read }) => !read).length,
  );

  return {
    add(data) {
      const base = {
        date: new Date(),
        id: randomUUID(),
      };

      /** @type {NotificationItem} */
      const newItem =
        data.mode === "panel"
          ? { ...data, ...base, dismissable: true, read: false }
          : { ...data, ...base };

      store.update((items) => [newItem, ...items]);

      return newItem;
    },

    changeNamespace(name, options) {
      if (typeof transitionStrategy === "function") {
        transitionStrategy(name, {
          clearOldKey: options.clearPrevious,
          merger: options.merge ? defaultMerger : undefined,
        });
      } else if (!options.merge) {
        // Fallback for in-memory stores: if no merge is requested,
        // moving to a new namespace is equivalent to clearing the state.
        this.clear();
      }
    },

    clear() {
      store.set([]);
    },

    clearPanels() {
      store.update((current) =>
        current.filter((item) => item.mode !== "panel"),
      );
    },

    clearToasts() {
      store.update((current) =>
        current.filter((item) => item.mode !== "toast"),
      );
    },

    get(id) {
      return get(store).find((item) => item.id === id);
    },

    markAllAsRead() {
      store.update((current) =>
        current.map((item) =>
          item.mode === "panel" ? { ...item, read: true } : item,
        ),
      );
    },

    markAsRead(id) {
      store.update((current) =>
        current.map((item) =>
          item.id === id && item.mode === "panel"
            ? { ...item, read: true }
            : item,
        ),
      );
    },

    merge(items, merger = defaultMerger) {
      store.update((current) => merger(current, items));
    },

    panelCount,

    get panels() {
      return panels;
    },

    remove(id) {
      store.update((current) => current.filter((item) => item.id !== id));
    },

    subscribe: store.subscribe,

    get toasts() {
      return toasts;
    },

    unreadCount,
  };
}

export default createNotificationStore;
