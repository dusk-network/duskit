import { getErrorFrom } from "../error/index.js";

import {
  NOTIFICATION_EVENT_KEY,
  NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY,
} from "./constants.js";
import type {
  NotificationInput,
  NotificationNamespaceOptions,
  NotificationPanelPayload,
  NotificationToastPayload,
} from "./notifications.js";

export interface NotificationEventMap {
  "@duskit:notificationnamespacechange": CustomEvent<{
    namespace: string;
    options: NotificationNamespaceOptions;
  }>;
  "@duskit:notify": CustomEvent<NotificationInput>;
}

type NotificationListener<K extends keyof NotificationEventMap> = (
  this: NotificationEmitter,
  event: NotificationEventMap[K],
) => any;

/**
 * We set up specific overloads while keeping the
 * basic `EventTarget` method types to gain
 * the correct type inference for the consumers.
 * The merge is safe, as it only narrows inherited methods.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export interface NotificationEmitter {
  addEventListener<K extends keyof NotificationEventMap>(
    type: K,
    listener: NotificationListener<K>,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof NotificationEventMap>(
    type: K,
    listener: NotificationListener<K>,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class NotificationEmitter extends EventTarget {
  /**
   * Returns a notification dispatcher bound to a specific identity.
   * If the identity changes before a method is called, the notification is discarded.
   *
   * The validation evaluates if the current identity matches the initial
   * snapshot by applying the `SameValueZero` comparison algorithm.
   *
   * @see [SameValueZero comparison](https://262.ecma-international.org/#sec-samevaluezero)
   * @param getIdentity A function returning the current identity value.
   */
  bounded(
    getIdentity: () => unknown,
  ): Pick<NotificationEmitter, "panel" | "toast"> {
    const snapshot = getIdentity();
    const isValid = () => {
      const identity = getIdentity();

      // SameValueZero
      return Object.is(snapshot, identity) || snapshot === identity;
    };

    const warnDiscarded = (type: "panel" | "toast") => {
      console.warn(
        `Notification discarded: identity context changed before dispatching "${type}"`,
      );
    };

    return {
      panel: (data) => (isValid() ? this.panel(data) : warnDiscarded("panel")),
      toast: (data) => (isValid() ? this.toast(data) : warnDiscarded("toast")),
    };
  }

  /**
   * Dispatches a namespace change event.
   * Passing an empty string should make the listener
   * revert to the initial namespace.
   *
   * @param name The new namespace identifier or an empty string to reset.
   * @param options Configuration for the transition.
   */
  namespace(name: string, options: NotificationNamespaceOptions) {
    this.dispatchEvent(
      new CustomEvent(NOTIFICATION_NAMESPACE_CHANGE_EVENT_KEY, {
        detail: { namespace: name, options },
      }),
    );
  }

  panel(data: NotificationPanelPayload) {
    this.dispatchEvent(
      new CustomEvent(NOTIFICATION_EVENT_KEY, {
        detail: { ...data, mode: "panel" },
      }),
    );
  }

  toast(data: NotificationToastPayload) {
    this.dispatchEvent(
      new CustomEvent(NOTIFICATION_EVENT_KEY, {
        detail: { ...data, mode: "toast" },
      }),
    );
  }
}

export const notifier = new NotificationEmitter();

/** Toasts why a clipboard write failed. */
export function notifyCopyError(reason: unknown) {
  const error = getErrorFrom(reason);

  notifier.toast({
    dismissable: false,
    ...(error.name === "NotAllowedError"
      ? { text: "Clipboard access denied", title: "Not allowed" }
      : { text: error.message, title: "Error" }),
    type: "error",
  });
}
