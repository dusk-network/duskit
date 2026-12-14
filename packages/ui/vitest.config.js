import { svelte } from "@sveltejs/vite-plugin-svelte";

import createVitestConfig from "../../config/vitest.js";

const utilities =
  "src/{date,encoding,error,http,math,promise,string,svelte-actions,svelte-stores}/**";

export default createVitestConfig({
  plugins: [svelte()],
  resolve: {
    // Vitest runs in Node, but these are DOM tests (jsdom). Prefer browser export
    // conditions so Svelte resolves to the client runtime (where `mount()` exists).
    conditions: ["browser"],
  },
  test: {
    coverage: {
      // `icons` only holds path constants: there is nothing to execute.
      exclude: ["src/**/__tests__/**", "src/icons/**", "src/test-helpers/**"],
      include: ["src/**/*.{js,ts,svelte}"],
      provider: "istanbul",
      thresholds: { [utilities]: { 100: true } },
    },
    env: { TZ: "UTC" },
    environment: "jsdom",
    setupFiles: ["./src/__tests__/setup.js"],
  },
});
