import type { Meta, StoryObj } from "@storybook/react-vite";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

const meta = {
    component: TableRow,
    title: "Building blocks/Tables & paging/TableRow",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        children: (
            <>
                <TableCell>Senior UX Designer</TableCell>
                <TableCell align="end">12</TableCell>
            </>
        ),
    },
    argTypes: {
        children: { control: false },
        className: { control: false },
    },
    render: (args) => (
        <TableRoot aria-label="Job ads" columnWidths={[{}, {}]}>
            <TableBody>
                <TableRow {...args} />
            </TableBody>
        </TableRoot>
    ),
} satisfies Meta<typeof TableRow>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A hovered row gets a rounded fill; rows have no lines between them.
 */
export const Default: Story = {};
