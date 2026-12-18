import { defineConfig } from "vite";

import { generateScopedName } from "./src/cssModules/generateScopedName";

export default defineConfig({
    css: {
        modules: {
            generateScopedName,
        },
    },
    build: {
        outDir: "lib",
        emptyOutDir: false,
        minify: false,
        lib: {
            entry: {
                index: "./src/index.ts",
                "table/index": "./src/table/index.ts",
            },
            formats: ["es"],
            cssFileName: "style",
        },
        rolldownOptions: {
            external: (source) => !source.startsWith(".") && !source.startsWith("/"),
            // With `preserveModules`, each file keeps its "use client", so the warning that bundling may lose it doesn't apply
            checks: { moduleLevelDirective: false },
            output: {
                preserveModules: true,
                preserveModulesRoot: "src",
                entryFileNames: "[name].js",
            },
        },
    },
});
