import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";

import { addComponentOverrideApiToManifests } from "./addComponentOverrideApiToManifests";
import { addComponentTokensToManifests } from "./addComponentTokensToManifests";
import { addStoryCodeToManifests } from "./addStoryCodeToManifests";
import { componentOverrideApiPlugin } from "./componentOverrideApiPlugin";
import { componentTokensPlugin } from "./componentTokensPlugin";
import { storyCodePlugin } from "./storyCodePlugin";

const config: StorybookConfig = {
    stories: ["../src/**/*.mdx", "../src/**/__stories__/*.stories.tsx"],
    addons: ["@storybook/addon-docs", "@storybook/addon-mcp", "@storybook/addon-vitest", "storybook-addon-tag-badges"],
    framework: "@storybook/react-vite",
    staticDirs: [{ from: "../src/docs/theme/__stories__/customization", to: "/customization" }],
    tags: {
        development: { defaultFilterSelection: "exclude" },
    },
    features: { componentsManifest: true },
    experimental_manifests: async (manifests, options) =>
        addComponentTokensToManifests(addComponentOverrideApiToManifests(await addStoryCodeToManifests(manifests, options))),
    viteFinal: (viteConfig) =>
        mergeConfig(viteConfig, {
            plugins: [storyCodePlugin(), componentTokensPlugin(), componentOverrideApiPlugin()],
            build: {
                // Base UI marks its modules with "use client", which has no meaning in the client-only Storybook bundle
                rolldownOptions: { checks: { moduleLevelDirective: false } },
            },
        }),
};

export default config;
