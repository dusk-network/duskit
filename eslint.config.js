import createEslintConfig from "./config/eslint.js";

export default createEslintConfig({
  environments: ["node"],
  ignores: ["apps/", "packages/"],
});
