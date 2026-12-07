import { defineConfig, globalIgnores } from "eslint/config";
import eslintConfigReact from "@dextinity/eslint-config/future/nestjs.js";

export default defineConfig([
    globalIgnores(["src/mikro-orm/migrations/**", "lib/**", "block-meta.json"]),
    ...eslintConfigReact,
    {
        rules: {
            "@dextinity/no-other-module-relative-import": "off",
        },
    },
    {
        // Helpers of the specs, which the build leaves out like the specs.
        files: ["src/**/__tests__/**"],
        rules: {
            "import/no-extraneous-dependencies": ["error", { devDependencies: true }],
        },
    },
]);
