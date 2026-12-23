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
        selected: { control: "boolean" },
        dropTarget: { control: "boolean" },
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

/**
 * A selected row gets a soft accent fill, e.g. while its checkbox is checked.
 */
export const Selected: Story = {
    args: { selected: true },
};

/**
 * While the user drags items over a row, e.g. a folder in a list of files, the row shows that they go there.
 */
export const DropTarget: Story = {
    args: { dropTarget: true },
};

/**
 * A row that takes the focus itself, e.g. in a list of files that the arrow keys move through, shows a ring around the whole row.
 */
export const Focusable: Story = {
    args: { tabIndex: 0, "aria-label": "Senior UX Designer" },
};
