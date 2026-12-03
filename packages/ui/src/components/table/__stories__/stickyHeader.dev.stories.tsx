import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor } from "storybook/test";

import { TableRoot } from "../TableRoot";
import tableRootMeta, { StickyHeader } from "./TableRoot.stories";

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: tableRootMeta.decorators,
    args: tableRootMeta.args,
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

export const StickyHeaderKeepsFocusedRowInView: Story = {
    args: StickyHeader.args,
    render: StickyHeader.render,
    play: async ({ canvas }) => {
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const links = canvas.getAllByRole("link");
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + links[4].getBoundingClientRect().top - stickyOffset - 4, behavior: "instant" });
            links[5].focus({ preventScroll: true });
            await userEvent.tab({ shift: true });
            await expect(links[4]).toHaveFocus();
            await waitFor(() => {
                const linkRect = links[4].getBoundingClientRect();
                expect(links[4].contains(document.elementFromPoint(linkRect.left + 4, linkRect.top + 4))).toBe(true);
            });
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};
