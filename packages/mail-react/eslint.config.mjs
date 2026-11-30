import { defineConfig, globalIgnores } from "eslint/config";
import eslintConfigReact from "@dextinity/eslint-config/future/react.js";

export default defineConfig([
    globalIgnores(["lib/**", "src/**/*.generated.ts", "block-meta.json"]),
    ...eslintConfigReact,
    {
        rules: {
            "@dextinity/no-other-module-relative-import": "off",
        },
    },
    {
        files: ["src/**/*.stories.tsx", "src/**/*.test.ts", "src/**/*.test.tsx", "src/storybook/**", "src/docs/**"],
        rules: {
            "@calm/react-intl/missing-formatted-message": "off",
            "react/jsx-no-literals": "off",
        },
    },
    {
        files: ["src/storybook/**"],
        languageOptions: {
            parserOptions: {
                // These files opt into the classic runtime via `@jsx` pragmas, which typescript-eslint ignores when tsconfig uses `react-jsx`
                jsxPragma: "React",
            },
        },
        rules: {
            "no-restricted-imports": "off",
        },
    },
]);
