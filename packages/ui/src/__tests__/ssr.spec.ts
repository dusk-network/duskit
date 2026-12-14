/** @vitest-environment node */
import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import Card from "../card/Card.svelte";
import ContentSwitch from "../content-switch/ContentSwitch.svelte";
import RelativeTime from "../relative-time/RelativeTime.svelte";
import Rerender from "../rerender/Rerender.svelte";
import Tabs from "../tabs/Tabs.svelte";
import { textSnippet } from "../test-helpers/index.js";
import Tooltip from "../tooltip/Tooltip.svelte";

describe("SSR and helper regressions", () => {
  const items = [
    { id: "first", label: "First" },
    { id: "second", label: "Second" },
  ];

  it("renders the selected tab with tabindex=0 during SSR in Tabs and ContentSwitch", () => {
    for (const Component of [Tabs, ContentSwitch]) {
      const { body } = render(Component, {
        props: { items, selectedTab: "second" },
      });

      expect(body).toContain('tabindex="0"');
      expect(body).toMatch(
        /data-tabid="second"[^>]*tabindex="0"|tabindex="0"[^>]*data-tabid="second"/,
      );
    }
  });

  it("renders Tooltip on the server without browser observers", () => {
    const { body } = render(Tooltip, { props: { id: "ssr-tip" } });

    expect(body).toContain('id="ssr-tip"');
    expect(body).toContain('role="tooltip"');
  });

  it("initializes Rerender and RelativeTime synchronously during SSR", () => {
    const upper = createRawSnippet<[string]>((getValue) => ({
      render: () => `<b>${getValue().toUpperCase()}</b>`,
    }));

    const rerendered = render(Rerender, {
      props: {
        children: upper as never,
        generateValue: () => "ready",
      },
    });
    expect(rerendered.body).toContain("<b>READY</b>");

    const relative = render(RelativeTime, {
      props: {
        children: upper,
        date: new Date(Date.now() - 60_000),
      },
    });
    expect(relative.body).toMatch(/<b>[^<]+<\/b>/);
  });

  it("escapes markup in textSnippet", () => {
    const { body } = render(Card, {
      props: {
        children: textSnippet("<img src=x onerror=alert(1)>"),
      },
    });

    expect(body).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(body).not.toContain("<img");
  });
});
