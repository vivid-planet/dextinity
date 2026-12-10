import type { Meta, StoryObj } from "@storybook/react-vite";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

const meta = {
    component: TableBody,
    title: "Building blocks/Tables & paging/TableBody",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        children: (
            <>
                <TableRow>
                    <TableCell>Senior UX Designer</TableCell>
                    <TableCell align="end">12</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell>Frontend Developer</TableCell>
                    <TableCell align="end">31</TableCell>
                </TableRow>
            </>
        ),
    },
    argTypes: {
        children: { control: false },
        className: { control: false },
    },
    render: (args) => (
        <TableRoot aria-label="Job ads" columnWidths={[{}, {}]}>
            <TableBody {...args} />
        </TableRoot>
    ),
} satisfies Meta<typeof TableBody>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
