import createVitestConfig from "../../config/vitest.js";

export default createVitestConfig({ test: { environment: "jsdom" } });
