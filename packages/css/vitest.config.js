import createVitestConfig from "../../config/vitest.js";

export default createVitestConfig({
  test: {
    forceRerunTriggers: [
      "**/*.css",
      "**/package.json/**",
      "**/vite.config.*/**",
      "**/vitest.config.*/**",
    ],
  },
});
