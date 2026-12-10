import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
    framework: "@storybook/react-vite",
    stories: ["../src/**/*.@(mdx|stories.tsx)"],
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
        { name: "@dextinity/mail-react/storybook", options: { disablePreviewAnnotations: true } },
    ],

    env: (config) => ({
        ...config,
        MUI_LICENSE_KEY: process.env.MUI_LICENSE_KEY || "",
    }),
    staticDirs: ["../public"],
    viteFinal: (viteConfig) =>
        mergeConfig(viteConfig, {
            build: {
                // Dependencies such as MUI mark their modules with "use client", which has no meaning in the client-only Storybook bundle
                rolldownOptions: { checks: { moduleLevelDirective: false } },
            },
        }),
    refs: (config, { configType }) => {
        return {
            "@dextinity/admin": {
                title: "@dextinity/admin",
                url: configType === "DEVELOPMENT" ? "http://localhost:26646/" : chromaticUrl("68e7b70f15b8f51dac492af6"),
            },
            "@dextinity/cms-admin": {
                title: "@dextinity/cms-admin",
                url: configType === "DEVELOPMENT" ? "http://localhost:26647/" : chromaticUrl("69df3371c46abe69b5199825"),
            },
            "@dextinity/mail-react": {
                title: "@dextinity/mail-react",
                url: configType === "DEVELOPMENT" ? "http://localhost:6066/" : chromaticUrl("69df33e9280a36be495d6521"),
            },
            "@dextinity/ui": {
                title: "@dextinity/ui",
                url: configType === "DEVELOPMENT" ? "http://localhost:26648/" : chromaticUrl("6adb09e1f667e1e0e9a4a772"),
            },
        };
    },
    storySorts: [
        (a, b) => {
            const orderGettingStarted = [
                "docs-getting-started-installation",
                "docs-getting-started-structure",
                "docs-getting-started-develop-in-project",
                "docs-getting-started-how-to-write-stories",
                "docs-getting-started",
            ];
            const orderComponents = [
                "docs-components-master",
                "docs-components-menu",
                "docs-components-appheader",
                "docs-components-toolbar",
                "docs-components-table",
                "docs-components-stack",
                "docs-components-edit-dialog",
                "docs-components-error-handling",
                "docs-components-router",
                "docs-components-router-tabs",
                "docs-components-selection",
                "docs-components-datagrid",
                "docs-components-color-picker",
                "docs-components-date-picker",
                "docs-components-react-select",
                "docs-components-rich-text-editor",
                "docs-components",
            ];
            const orderForm = [
                "docs-form-overview",
                "docs-form-validation",
                "docs-form-layout",
                "docs-form-components-date-time-pickers",
                "docs-form-components-finalform",
                "docs-form-components-fieldcontainer",
                "docs-form-components-field",
                "docs-form-components-formsection",
                "docs-form-components-finalform-fields",
                "docs-form-components",
            ];
            const orderHooks = ["docs-hooks-hooks", "docs-hooks"];
            const orderHelper = ["docs-helper-clipboard"];
            const orderIcons = ["docs-icons-all-icons", "docs-icons-usage", "docs-icons"];
            const orderBestPractices = ["docs-best-practices-overview", "docs-best-theme-and-styling", "docs-best-practices"];
            const orderDevelopment = ["docs-development-overview", "docs-development-create-a-component-with-theme-support", "docs-development"];

            const order = [
                "docs-intro-",
                ...orderGettingStarted,
                ...orderComponents,
                ...orderForm,
                ...orderHooks,
                ...orderHelper,
                ...orderIcons,
                ...orderBestPractices,
                ...orderDevelopment,
                "admin-",
                "stories-",
            ];

            const aName = a.id;
            const bName = b.id;

            const aIdx = order.findIndex((i) => aName.indexOf(i) > -1);
            const bIdx = order.findIndex((i) => bName.indexOf(i) > -1);
            return aIdx - bIdx;
        },
    ],
};

// On Netlify deploy-previews, `HEAD` is the PR source branch; on branch-deploys, `BRANCH` is the deployed branch.
// Chromatic publishes a build per branch at `https://<sanitized-branch>--<projectId>.chromatic.com`,
// where the branch is lowercased, runs of unsupported characters become a single `-`, and the
// result is truncated to 37 characters. See https://www.chromatic.com/docs/permalinks/.
function chromaticUrl(projectId: string): string {
    const branch = process.env.HEAD ?? process.env.BRANCH ?? "main";
    const sanitizedBranch = branch
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 37);
    return `https://${sanitizedBranch}--${projectId}.chromatic.com`;
}

export default config;
