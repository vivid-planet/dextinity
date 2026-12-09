import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Panel } from "../../panel/Panel";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import tableRootMeta from "./TableRoot.stories";

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    tags: ["development", "!autodocs", "!manifest"],
    decorators: tableRootMeta.decorators,
    args: tableRootMeta.args,
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The columns' minimum width of 460px fits into the panel including its padding, but not into the space between the padding.
 */
export const ScrollAreaTakesFocusWhenTableOverflowsOnlyIntoPanelPadding: Story = {
    render: (args) => (
        <div style={{ inlineSize: 500 }}>
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell>Senior UX Designer</TableCell>
                            <TableCell>Vienna</TableCell>
                            <TableCell align="end">12</TableCell>
                        </TableRow>
                    </TableBody>
                </TableRoot>
            </Panel>
        </div>
    ),
    play: async ({ canvas }) => {
        await expect(await canvas.findByRole("region", { name: "Job ads" })).toBeInTheDocument();
    },
};
