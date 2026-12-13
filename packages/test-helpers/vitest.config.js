import { svelte } from "@sveltejs/vite-plugin-svelte";

import createVitestConfig from "../../config/vitest.js";

export default createVitestConfig({
  plugins: [svelte()],
  test: {
    coverage: {
      include: ["src/**/*.{js,ts,svelte}"],
      provider: "istanbul",
    },
    environment: "jsdom",
    passWithNoTests: true,
  },
});
