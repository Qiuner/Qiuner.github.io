import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  site: "https://qiuner.github.io",
  build: {
    assets: "_assets",
  },
});
