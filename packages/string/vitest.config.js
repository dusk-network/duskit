import createVitestConfig from "../../config/vitest.js";

export default createVitestConfig({
  test: { setupFiles: ["./vite-setup.js"] },
});
