import { getErrorFrom } from "@duskit/error";

import notifier from "./notifier";

/**
 * Toasts why a clipboard write failed.
 *
 * @param {unknown} reason
 */
function notifyCopyError(reason) {
  const error = getErrorFrom(reason);

  notifier.toast({
    dismissable: false,
    ...(error.name === "NotAllowedError"
      ? { text: "Clipboard access denied", title: "Not allowed" }
      : { text: error.message, title: "Error" }),
    type: "error",
  });
}

export default notifyCopyError;
