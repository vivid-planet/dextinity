import { parameters as mailParameters } from "../src/storybook/preview.ts";

export { decorators, initialGlobals } from "../src/storybook/preview.ts";

export const parameters = {
    ...mailParameters,
    layout: "fullscreen",
    options: {
        storySort: {
            order: [
                "Docs",
                [
                    "Intro",
                    "Email Basics",
                    "Email Client Pitfalls",
                    "Theme and Configuration",
                    "Components",
                    "Styling and Customization",
                    "Custom Components",
                    "Layout Patterns",
                    "Dark Mode",
                    "Blocks",
                    "Rendering and Preview",
                ],
                "Examples",
                "Layout Patterns",
                "Components",
                "Blocks",
                "*",
            ],
        },
    },
    docs: {
        toc: { headingSelector: "h2, h3" },
    },
};
