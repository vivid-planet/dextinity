import { defineConfig, globalIgnores } from "eslint/config";
import { restrictedImportPatterns } from "@dextinity/eslint-config/core.js";
import eslintConfigReact, { restrictedImportPaths } from "@dextinity/eslint-config/future/react.js";
import storybook from "eslint-plugin-storybook";

export default defineConfig([
    globalIgnores(["lib/**"]),
    ...eslintConfigReact,
    {
        rules: {
            "@dextinity/no-other-module-relative-import": "off",
            "@dextinity/no-false-prop-default": "error",
        },
    },
    ...storybook.configs["flat/recommended"],
    {
        files: ["src/**/*.stories.tsx", "src/**/*.test.ts", "src/**/*.test.tsx", "src/storybook/**"],
        rules: {
            "react/jsx-no-literals": "off",
        },
    },
    {
        files: ["src/**"],
        ignores: ["src/table/**", "src/**/__stories__/**", "src/**/__tests__/**", "src/storybook/**"],
        settings: {
            // Without it, `import/no-restricted-paths` can't resolve the TypeScript files and lets every import through
            "import/resolver": { node: { extensions: [".ts", ".tsx"] } },
        },
        rules: {
            "no-restricted-imports": [
                "error",
                {
                    paths: restrictedImportPaths,
                    patterns: [
                        ...restrictedImportPatterns,
                        {
                            group: ["@tanstack/*"],
                            message: "Import TanStack only in src/table/, so that the main entry point works without it.",
                        },
                    ],
                },
            ],
            "import/no-restricted-paths": [
                "error",
                {
                    basePath: import.meta.dirname,
                    zones: [
                        {
                            target: "./src",
                            from: "./src/table",
                            message: "The main entry point doesn't import the table entry point (src/table/).",
                        },
                    ],
                },
            ],
        },
    },
]);
