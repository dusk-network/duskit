import { defineConfig } from "vitest/config";

/**
 * Options in `test` replace the defaults, they aren't merged.
 *
 * @param {import("vitest/config").ViteUserConfig} [config]
 */
const createVitestConfig = ({ test, ...config } = {}) =>
  defineConfig({
    ...config,
    test: {
      coverage: {
        include: ["src/**/*.{js,ts}"],
        provider: "istanbul",
        thresholds: { 100: true },
      },
      environment: "node",
      include: ["src/**/*.{test,spec}.{js,ts}"],
      ...test,
    },
  });

export default createVitestConfig;
