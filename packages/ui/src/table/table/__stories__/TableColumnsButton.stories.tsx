import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ColumnVisibilityState, createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { fn } from "storybook/test";

import { FilterBar } from "../../../components/filterBar/FilterBar";
import { Panel } from "../../../components/panel/Panel";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { useControlledArg } from "../../../storybook/storyArgs";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Table } from "../Table";
import { TableColumnsButton, type TableColumnsButtonProps } from "../TableColumnsButton";
import { type DefaultTableFeatures, useTable } from "../useTable";

type TableColumnsButtonStoryArgs = Omit<TableColumnsButtonProps, "table">;

const meta = {
    component: TableColumnsButton,
    title: "Table/TableColumnsButton",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { open: false, onOpenChange: fn() },
    argTypes: {
        table: { control: false },
        open: { control: "boolean" },
        onOpenChange: { control: false },
        labels: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
    render: function Render(args: TableColumnsButtonStoryArgs, context: { id: string }) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
            applicants: number;
        }
        const [jobAds] = useState<JobAd[]>([
            { id: "1", title: "Senior UX Designer", location: "Vienna", applicants: 12 },
            { id: "2", title: "Frontend Developer", location: "Graz", applicants: 31 },
            { id: "3", title: "Product Owner CMS", location: "Linz", applicants: 4 },
        ]);
        const [globalFilter, setGlobalFilter] = useState("");
        const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({ applicants: false });
        const [open, setOpen] = useControlledArg(args, "open", context);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200, enableHiding: false }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { globalFilter, columnVisibility },
            onGlobalFilterChange: setGlobalFilter,
            onColumnVisibilityChange: setColumnVisibility,
        });

        return (
            <Panel>
                <Table
                    aria-label="Job ads"
                    table={table}
                    toolbar={
                        <FilterBar
                            searchValue={globalFilter}
                            onSearchChange={(value) => table.setGlobalFilter(value)}
                            actions={
                                <TableColumnsButton
                                    {...args}
                                    table={table}
                                    open={open}
                                    onOpenChange={(nextOpen) => {
                                        args.onOpenChange(nextOpen);
                                        setOpen(nextOpen);
                                    }}
                                />
                            }
                        />
                    }
                />
            </Panel>
        );
    },
} satisfies Meta<typeof TableColumnsButton>;

export default meta;

type Story = StoryObj<Meta<TableColumnsButtonStoryArgs>>;

export const Default: Story = {};
