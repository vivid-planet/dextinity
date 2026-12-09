import type { Meta, StoryObj } from "@storybook/react-vite";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";

const meta = {
    component: TableHeader,
    title: "Building blocks/Tables & paging/TableHeader",
    decorators: [noTopBarDecorator, themeDecorator],
    args: {
        children: (
            <>
                <TableHeaderCell>Title</TableHeaderCell>
                <TableHeaderCell align="end">Applicants</TableHeaderCell>
            </>
        ),
    },
    argTypes: {
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
        <TableRoot aria-label="Job ads" columnWidths={[{}, {}]}>
            <TableHeader {...args} />
        </TableRoot>
    ),
} satisfies Meta<typeof TableHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A line below the header separates it from the rows.
 */
export const Default: Story = {};
