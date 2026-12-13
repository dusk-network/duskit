import { svelte } from "@sveltejs/vite-plugin-svelte";

import createVitestConfig from "../../config/vitest.js";

export default createVitestConfig({
  plugins: [svelte()],
  resolve: {
    // Vitest runs in Node, but these are DOM tests (jsdom). Prefer browser export
    // conditions so Svelte resolves to the client runtime (where `mount()` exists).
    conditions: ["browser"],
  },
  test: {
    coverage: {
      include: ["src/**/*.{js,ts,svelte}"],
      provider: "istanbul",
    },
    environment: "jsdom",
    globalSetup: ["./vite-global-setup.js"],
    setupFiles: ["./vite-setup.js"],
  },
});
