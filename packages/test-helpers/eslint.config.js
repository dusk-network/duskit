import svelte from "eslint-plugin-svelte";

import createEslintConfig from "../../config/eslint.js";

export default createEslintConfig({ plugins: svelte.configs.recommended });
