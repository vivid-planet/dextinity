import type { Meta, StoryObj } from "@storybook/react-vite";

import { CmsPrototype } from "../cmsPrototype/CmsPrototype";

/**
 * Clickable prototypes of whole apps, to get a feel for the user experience: the navigation opens the pages, which are the live
 * examples of the page types.
 */
const meta = {
    title: "Prototypes",
    tags: ["!autodocs", "!manifest"],
    parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A classic website CMS: the page tree opens the page editor, the news list opens the article form, and the assets show their
 * details and where they are used.
 */
export const Cms: Story = {
    name: "CMS",
    render: () => <CmsPrototype />,
};
