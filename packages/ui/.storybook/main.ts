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
    // Mirrors the structure of the design system draft
    storySorts: [
        {
            order: [
                "Intro",
                "Foundations",
                [
                    "Colors",
                    "OKLCH color space",
                    "Typography",
                    "Spacing, radii & material",
                    "Layout",
                    ["Overview", "Stack", "Inline", "Grid", "Section", "Split"],
                    "Tokens",
                    "Icons",
                    ["Icon", "All icons", "Customize icons"],
                    "Motion",
                    "Theme",
                    ["Overview", "Customize brand", "Theme"],
                    "Components",
                ],
                "Building blocks",
                [
                    "Buttons",
                    "Form fields",
                    "Selection & toggles",
                    "Status, tags & badges",
                    "Tables & paging",
                    "Tree",
                    "Panels, cards & metrics",
                    "Page header, breadcrumbs & links",
                    "Media & upload",
                    "Blocks & preview",
                    "Loading & save state",
                    "Menus & messages",
                    "Modals & overlays",
                ],
                "Table",
                ["Overview", "Table", "TableColumnsButton"],
                "Shell",
                ["App frame", "Navigation", "Top bar & scope", "Search & commands"],
                "Patterns",
                [
                    "Search & filter",
                    "Multi-select",
                    "Save & status",
                    "Undo instead of confirm",
                    "Empty, loading & error",
                    "Translation at the field",
                    "Drag & drop",
                    "Keyboard shortcuts",
                    "Actions",
                    "Forms",
                    "Page layout",
                    "Toolbar",
                    "Main navigation",
                    "App shell",
                ],
                "Page types",
                ["Overview", "List", "Page tree", "Page detail", "Asset library", "Asset detail", "Asset selection", "List + side panel"],
                "Workbench",
                ["Shell", "Canvas"],
            ],
        },
    ],
};

export default config;
