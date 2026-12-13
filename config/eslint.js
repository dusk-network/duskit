import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier/flat";
import globals from "globals";

/**
 * @param {Object} [options]
 * @param {("browser" | "node")[]} [options.environments]
 * @param {string[]} [options.ignores]
 * @param {import("eslint").Linter.Config[]} [options.plugins] applied before Prettier's config, which turns off conflicting rules
 * @param {import("eslint").Linter.RulesRecord} [options.rules]
 */
const createEslintConfig = ({
  environments = ["browser", "node"],
  ignores = ["coverage/"],
  plugins = [],
  rules = {},
} = {}) =>
  defineConfig([
    js.configs.recommended,
    plugins,
    prettierConfig,
    {
      languageOptions: {
        globals: Object.assign({}, ...environments.map((env) => globals[env])),
      },
      rules,
    },
    globalIgnores(ignores),
  ]);

export default createEslintConfig;
