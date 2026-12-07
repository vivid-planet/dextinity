import type { Meta, StoryObj } from "@storybook/react-vite";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";

const meta = {
    component: TableCell,
    title: "Building blocks/Tables & paging/TableCell",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { children: "Senior UX Designer" },
    argTypes: {
        align: { control: "radio", options: ["start", "center", "end"] },
        children: { control: "text" },
        className: { control: false },
    },
    render: (args) => (
        <TableRoot aria-label="Job ads" columnWidths={[{}]}>
            <TableBody>
                <TableRow>
                    <TableCell {...args} />
                </TableRow>
            </TableBody>
        </TableRoot>
    ),
} satisfies Meta<typeof TableCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
