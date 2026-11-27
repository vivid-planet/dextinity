import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { Panel } from "../../panel/Panel";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    decorators: [themeDecorator],
    args: { "aria-label": "Job ads", children: null },
    argTypes: {
        children: { control: false },
        className: { control: false },
        style: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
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
                    <TableRow>
                        <TableCell>Frontend Developer</TableCell>
                        <TableCell>Graz</TableCell>
                        <TableCell align="end">31</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Product Owner CMS</TableCell>
                        <TableCell>Linz</TableCell>
                        <TableCell align="end">4</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        </Panel>
    ),
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The table has no frame of its own and sits in a `Panel`.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ canvas }) => {
        if (window.matchMedia("(forced-colors: active)").matches) {
            await expect(getComputedStyle(canvas.getByRole("columnheader", { name: "Title" })).borderBottomStyle).toBe("solid");
        }
    },
};
