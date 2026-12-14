/** @vitest-environment node */
import { render } from "svelte/server";
import { writable } from "svelte/store";
import { afterAll, describe, expect, it, vi } from "vitest";

// Direct imports, so that only what is rendered here gets compiled for the server
import { createNotificationStore } from "../__shared__/notifications.js";
import ToastContainer from "../toast-container/ToastContainer.svelte";

describe("ToastContainer SSR", () => {
  vi.useFakeTimers();

  afterAll(() => {
    vi.useRealTimers();
  });

  it("should render its toasts on the server without starting any timer", () => {
    const store = createNotificationStore(
      writable([
        {
          date: new Date(),
          dismissable: true,
          id: "id-1",
          mode: "toast",
          timeout: 4000,
          title: "Custom title 1",
          type: "info",
        },
      ]),
    );
    const { body } = render(ToastContainer, { props: { store } });

    expect(body).toContain("Custom title 1");
    expect(vi.getTimerCount()).toBe(0);
  });
});
