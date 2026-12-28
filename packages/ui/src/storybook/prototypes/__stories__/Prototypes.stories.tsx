import type { Meta, StoryObj } from "@storybook/react-vite";

import { CmsPrototype } from "../cmsPrototype/CmsPrototype";
import { ContentLibraryPrototype } from "../contentLibraryPrototype/ContentLibraryPrototype";
import { HistoryPrototype } from "../historyPrototype/HistoryPrototype";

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

/**
 * The Content Library: a scope of centrally provided pages and blocks. Editors browse it with the scope switcher and copy a page, a page
 * with its subpages, several pages at once, or a single block into a scope they can edit, with the assets the copy needs. Files and
 * folders of the asset library are copied the same way. Editors see only published pages and their assets; Library Admins prepare
 * and publish them in the CMS's page tree and asset library. Storybook's toolbar, or a menu of the
 * Workbench, switches the role, the number of scopes the user can copy to, and whether copying fails.
 */
export const ContentLibrary: Story = {
    render: () => <ContentLibraryPrototype />,
};

/**
 * The history of changes in a product catalog: the overview lists what changed in all products and manufacturers, and a row opens the
 * history of its item at this change, with the old and the new values. In the form of a product, the same history opens in a dialog;
 * what is published there appears in the history. Storybook's toolbar, or a menu of the Workbench, switches whether changes that one
 * person published in quick succession count as one.
 */
export const ChangeHistory: Story = {
    render: () => <HistoryPrototype />,
};
