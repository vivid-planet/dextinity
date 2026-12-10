import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
    stories: ["../src/**/*.mdx", "../src/**/__stories__/*.stories.@(js|jsx|mjs|ts|tsx)"],
    staticDirs: ["./public"],

    addons: [
        {
            name: "@storybook/addon-docs",
            options: {
                mdxPluginOptions: {
                    mdxCompileOptions: {
                        remarkPlugins: [remarkGfm],
                    },
                },
            },
        },
        "@storybook/addon-vitest",
        "storybook-addon-tag-badges",
    ],
    tags: {
        development: { defaultFilterSelection: "exclude" },
    },
    framework: "@storybook/react-vite",
    viteFinal: (viteConfig) =>
        mergeConfig(viteConfig, {
            build: {
                // Dependencies such as MUI mark their modules with "use client", which has no meaning in the client-only Storybook bundle
                rolldownOptions: { checks: { moduleLevelDirective: false } },
            },
        }),
    storySorts: [
        {
            order: [
                "Docs",
                [
                    "Components",
                    [
                        "Master",
                        "AppHeader",
                        "Toolbar",
                        "Table",
                        ["Basics", "TableQuery", "Sorting", "Pagination", "Filterbar", "Excel Export", "TableDndOrder", "Selection Table"],
                        "Stack",
                        "Edit Dialog",
                        "Error Handling",
                        "Router",
                        "Selection",
                        "DataGrid",
                        "Color Picker",
                    ],
                    "Form",
                    ["Overview", "Validation", "Layout", "Components", ["FinalForm", "FieldContainer", "Field", "FormSection", "FinalForm Fields"]],
                    "Hooks",
                    ["Hooks"],
                    "Helper",
                    "Best Practices",
                ],
                "components",
            ],
        },
    ],
};
export default config;
