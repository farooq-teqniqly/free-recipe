import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "free-recipe",
    compatibilityDate: "2026-10-26",
    entrypoint: "src/index.js",
    observability: {
      enabled: true,
    },
  },
});
