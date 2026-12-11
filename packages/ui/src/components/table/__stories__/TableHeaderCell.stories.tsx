import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { TableRoot } from "../TableRoot";

const meta = {
    component: TableHeaderCell,
    title: "Building blocks/Tables & paging/TableHeaderCell",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { children: "Title" },
    argTypes: {
        align: { control: "radio", options: ["start", "center", "end"] },
        sort: { control: "radio", options: ["ascending", "descending", "none"] },
        sortPosition: { control: "number" },
        sortTooltip: { control: false },
        children: { control: "text" },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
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

export const Default: Story = {
    argTypes: { sort: { control: false } },
};

/**
 * With `onSort`, the title is a button, and an arrow after it shows the order of the sorted column.
 */
export const Sortable: Story = {
    args: { sort: "ascending", onSort: fn() },
    render: (args, context) => {
        const [sort, setSort] = useControlledArg(args, "sort", context);
        return (
            <TableRoot aria-label="Job ads" columnWidths={[{}]}>
                <TableHeader>
                    <TableHeaderCell
                        {...args}
                        sort={sort}
                        onSort={(details) => {
                            args.onSort?.(details);
                            setSort(sort === "ascending" ? "descending" : sort === "descending" ? "none" : "ascending");
                        }}
                    />
                </TableHeader>
            </TableRoot>
        );
    },
};
