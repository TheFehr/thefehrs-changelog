import { defineConfig } from "vite";

export default defineConfig({
  base: "/modules/thefehrs-changelog/",
  build: {
    lib: { entry: "src/main.ts", formats: ["es"], fileName: () => "main.js" },
    emptyOutDir: true,
    sourcemap: true,
  },
});
