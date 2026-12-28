import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";

const config: StorybookConfig = {
    stories: ["../src/**/*.mdx", "../src/**/*.stories.tsx"],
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
        "@storybook/addon-mcp",
        "@storybook/addon-vitest",
    ],
    framework: "@storybook/react-vite",
    features: { componentsManifest: true, experimentalCodeExamples: true },
};

export default config;
