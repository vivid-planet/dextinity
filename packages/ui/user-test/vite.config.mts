import { resolve } from "node:path";
import { defineConfig } from "vite";
import { generateScopedName } from "../src/cssModules/generateScopedName";
export default defineConfig({
    root: import.meta.dirname,
    base: "./",
    css: { modules: { generateScopedName } },
    build: {
        outDir: process.env.OUT ?? "dist", emptyOutDir: true, assetsInlineLimit: 4096,
        rolldownOptions: { input: { index: resolve(import.meta.dirname, "index.html"), grid: resolve(import.meta.dirname, "grid.html") } },
    },
});
