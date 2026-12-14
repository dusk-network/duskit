import { getContext } from "svelte";
import { derived, get, type Readable, type Writable } from "svelte/store";

import { randomUUID } from "../string/index.js";

import { NOTIFICATION_CONTEXT_KEY } from "./constants.js";
import type { StatusType } from "./types.js";

export type NotificationNamespaceOptions = {
  /**
   * Permanently deletes the storage key of the previous namespace.
   * Set this to true when transitioning from an ephemeral state
   * to prevent orphan data accumulation.
   */
  clearPrevious: boolean;

  /**
   * Merges the notifications from the previous namespace into the new one.
   * Duplicate notifications (evaluated by their unique ID) must be discarded.
   */
  merge: boolean;
};

export interface NotificationInputBase {
  iconPath?: string;
  text?: string;
  title?: string;
  type: StatusType;
}

export interface NotificationPanelInput extends NotificationInputBase {
  mode: "panel";
}

export interface NotificationToastInput extends NotificationInputBase {
  dismissable: boolean;
  mode: "toast";
  timeout?: number;
}

export type NotificationInput = NotificationPanelInput | NotificationToastInput;

export type NotificationPanelPayload = Omit<NotificationPanelInput, "mode">;

export type NotificationToastPayload = Omit<NotificationToastInput, "mode">;

type NotificationIdentity = { date: Date; id: string };

export type NotificationPanelItem = NotificationPanelInput &
  NotificationIdentity & { dismissable: true; read: boolean };

export type NotificationToastItem = NotificationToastInput &
  NotificationIdentity;

export type NotificationItem = NotificationPanelItem | NotificationToastItem;

type NotificationMerger = (
  current: NotificationItem[],
  incoming: NotificationItem[],
) => NotificationItem[];

export interface NotificationStore extends Readable<NotificationItem[]> {
  add: (data: NotificationInput) => NotificationItem;

  /**
   * Changes the storage namespace atomically.
   * If the underlying store supports it, it performs an atomic rebind and merge.
   * Otherwise, it falls back to in-memory logic.
   *
   * @param name The new namespace identifier.
   * @param options Configuration for clearing or merging previous data.
   */
  changeNamespace: (
    name: string,
    options: NotificationNamespaceOptions,
  ) => void;

  clear: () => void;
  clearPanels: () => void;
  clearToasts: () => void;
  get: (id: string) => NotificationItem | undefined;
  markAllAsRead: () => void;
  markAsRead: (id: string) => void;

  /**
   * Merges an array of external notifications into the current state.
   * By default, it preserves chronological order and deduplicates based on ID.
   *
   * @param items The notifications to merge.
   * @param merger An optional custom logic to resolve conflicts.
   */
  merge: (items: NotificationItem[], merger?: NotificationMerger) => void;
  panelCount: Readable<number>;
  get panels(): Readable<NotificationPanelItem[]>;
  remove: (id: string) => void;
  get toasts(): Readable<NotificationToastItem[]>;
  unreadCount: Readable<number>;
}

export type NamespaceTransitionStrategy = (
  name: string,
  options: { clearOldKey?: boolean; merger?: NotificationMerger },
) => void;

/** Keeps the first item for each id, newest first. */
function normalize(items: NotificationItem[]): NotificationItem[] {
  const ids = new Set<string>();

  return items
    .filter(({ id }) => !ids.has(id) && ids.add(id))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

const defaultMerger: NotificationMerger = (current, incoming) =>
  normalize(incoming.concat(current));

/**
 * Creates a specialized store to manage the notification state.
 * By accepting a `Writable` store from the outside instead of instantiating
 * it internally, this factory acts as a pure domain decorator. This inversion
 * of control decouples the notification logic from any specific persistence
 * mechanism (like `localStorage` or session storage), making the system
 * fully agnostic and trivially easy to test in isolation.
 */
export function createNotificationStore(
  store: Writable<NotificationItem[]>,
  transitionStrategy?: NamespaceTransitionStrategy,
): NotificationStore {
  const isPanel = (item: NotificationItem) => item.mode === "panel";
  const isToast = (item: NotificationItem) => item.mode === "toast";
  const panels = derived(
    store,
    ($store) => $store.filter(isPanel) as NotificationPanelItem[],
  );
  const toasts = derived(
    store,
    ($store) => $store.filter(isToast) as NotificationToastItem[],
  );
  const markAsRead = (item: NotificationItem) =>
    isPanel(item) ? { ...item, read: true } : item;

  return {
    add(data) {
      const base = { date: new Date(), id: randomUUID() };
      const newItem: NotificationItem =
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

    clear: () => store.set([]),
    clearPanels: () =>
      store.update((current) => current.filter((item) => !isPanel(item))),
    clearToasts: () =>
      store.update((current) => current.filter((item) => !isToast(item))),
    get: (id) => get(store).find((item) => item.id === id),
    markAllAsRead: () => store.update((current) => current.map(markAsRead)),

    markAsRead(id) {
      store.update((current) =>
        current.map((item) => (item.id === id ? markAsRead(item) : item)),
      );
    },

    merge(items, merger = defaultMerger) {
      store.update((current) => merger(current, items));
    },

    panelCount: derived(panels, ($panels) => $panels.length),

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

    unreadCount: derived(
      panels,
      ($panels) => $panels.filter(({ read }) => !read).length,
    ),
  };
}

/**
 * Retrieves the `NotificationStore` in the current notification
 * context.
 *
 * @throws {Error} If no store is found in the appointed context.
 */
export function getNotificationContext(): NotificationStore {
  const store = getContext<NotificationStore>(NOTIFICATION_CONTEXT_KEY);

  if (!store) {
    throw new Error(
      "`getNotificationContext` must be used within a `NotificationProvider`",
    );
  }

  return store;
}
