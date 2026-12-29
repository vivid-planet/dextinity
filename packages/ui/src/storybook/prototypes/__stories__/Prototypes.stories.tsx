import type { Meta, StoryObj } from "@storybook/react-vite";

import { CmsPrototype } from "../cmsPrototype/CmsPrototype";
import { HistoryPrototype } from "../historyPrototype/HistoryPrototype";

/**
 * Clickable prototypes of whole apps, to get a feel for the user experience.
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
 * The history of changes in a product catalog: the overview lists what changed in all products and manufacturers, and a row opens the
 * history of its item at this change, with the old and the new values. In the form of a product, the same history opens in a dialog;
 * what is published there appears in the history. Changes that one person published in quick succession count as one.
 */
export const ChangeHistory: Story = {
    render: () => <HistoryPrototype />,
};
