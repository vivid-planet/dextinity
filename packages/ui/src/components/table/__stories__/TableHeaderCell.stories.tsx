import type { Meta, StoryObj } from "@storybook/react-vite";

import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";

const meta = {
    component: TableHeaderCell,
    title: "Building blocks/Tables & paging/TableHeaderCell",
    decorators: [themeDecorator],
    args: { children: "Title" },
    argTypes: {
        align: { control: "radio", options: ["start", "center", "end"] },
        children: { control: "text" },
        className: { control: false },
    },
    render: (args) => (
        <TableRoot aria-label="Job ads" columnWidths={[{}]}>
            <TableHeader>
                <TableHeaderCell {...args} />
            </TableHeader>
        </TableRoot>
    ),
} satisfies Meta<typeof TableHeaderCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
