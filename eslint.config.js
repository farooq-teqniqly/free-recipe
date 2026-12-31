import js from "@eslint/js";
import globals from "globals";
import { layerBoundaries } from "./scripts/eslint-layer-boundaries.js";

export default [
  { ignores: ["node_modules/", "coverage/", "dist/", ".wrangler/", ".cloudflare/"] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.node,
    },
    rules: {
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      curly: "error",
      complexity: ["error", 15],
      "max-params": ["error", 7],
    },
  },
  {
    files: ["src/web/**/*.js", "tests/web/**/*.js"],
    languageOptions: { globals: globals.browser },
  },
  layerBoundaries,
];
