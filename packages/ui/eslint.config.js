import svelte from "eslint-plugin-svelte";
import ts from "typescript-eslint";

import createEslintConfig from "../../config/eslint.js";

export default createEslintConfig({
  ignores: [".svelte-kit/", "coverage/", "dist/"],
  plugins: [
    ts.configs.recommended,
    svelte.configs.recommended,
    {
      files: ["**/*.svelte", "**/*.svelte.ts"],
      languageOptions: { parserOptions: { parser: ts.parser } },
    },
    {
      // The utility specs are JSDoc-typed JavaScript, with their own
      // conventions for the type checker directives.
      files: ["**/*.js"],
      rules: { "@typescript-eslint/ban-ts-comment": "off" },
    },
  ],
  rules: {
    "@typescript-eslint/no-explicit-any": "off",
    "@typescript-eslint/no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", ignoreRestSiblings: true },
    ],
    // TypeScript reports undefined names itself, and knows the DOM types.
    "no-undef": "off",
    // The plain `Map`s and `Set`s in the components are bookkeeping that
    // must not trigger updates.
    "svelte/prefer-svelte-reactivity": "off",
  },
});
