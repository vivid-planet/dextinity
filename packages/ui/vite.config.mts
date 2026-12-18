import { defaultClientConditions, defineConfig } from "vite";

import { generateScopedName } from "./src/cssModules/generateScopedName";

export default defineConfig({
    resolve: {
        // Resolves `#labels` to the source, e.g. in Storybook and in tests.
        // The build keeps the import as it is, so the bundler of the application picks the server or the client version.
        conditions: ["@dextinity/source", ...defaultClientConditions],
    },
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
                serverOutsideServerComponents: "./src/serverOutsideServerComponents.ts",
                // Entries for the targets of `#labels` in `package.json`, which the build doesn't follow, so it would drop their exports
                "components/labelsProvider/LabelsProvider": "./src/components/labelsProvider/LabelsProvider.tsx",
                "components/labelsProvider/serverLabels": "./src/components/labelsProvider/serverLabels.ts",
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
