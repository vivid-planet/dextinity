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
                server: "./src/server.ts",
                // The target of `#intl` in `package.json`, which the build doesn't follow, so it would drop the exports
                "intl/serverIntl": "./src/intl/serverIntl.ts",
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
