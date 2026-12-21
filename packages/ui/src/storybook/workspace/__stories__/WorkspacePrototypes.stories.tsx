import type { Meta, StoryObj } from "@storybook/react-vite";

import { CmsPrototype } from "../cmsPrototype/CmsPrototype";
import { ContentLibraryPrototype } from "../contentLibraryPrototype/ContentLibraryPrototype";

/**
 * Clickable prototypes of whole apps, to get a feel for the user experience: the navigation opens the pages, which are the live
 * examples of the page types. Open them in the workspace's Prototype tab.
 */
const meta = {
    title: "Workbench/Prototypes",
    // The story ids stay as before the rename, so that links and what the browser stored for them keep working
    id: "workspace-prototypes",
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

/**
 * The Content Library: a scope of centrally provided pages and blocks. Editors browse it with the scope switcher and copy a page, a page
 * with its subpages, or a single block into a scope they can edit, with the assets the copy needs. The prototype settings above the page
 * tree switch the role, the number of scopes the user can edit, and whether copying fails.
 */
export const ContentLibrary: Story = {
    render: () => <ContentLibraryPrototype />,
};
