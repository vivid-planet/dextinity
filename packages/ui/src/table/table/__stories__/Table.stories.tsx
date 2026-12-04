import type { Meta, StoryObj } from "@storybook/react-vite";
import { createColumnHelper, type RowData, type TableFeatures } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { fn } from "storybook/test";

import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { Panel } from "../../../components/panel/Panel";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { actionsColumn } from "../actionsColumn";
import { Table, type TableProps } from "../Table";
import { type DefaultTableFeatures, useTable } from "../useTable";

type TableStoryArgs = Omit<TableProps<TableFeatures, RowData>, "table" | "getRowProps">;

const meta = {
    component: Table,
    title: "Table/Table",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { "aria-label": "Job ads" },
    argTypes: {
        table: { control: false },
        emptyState: { control: false },
        getRowProps: { control: false },
        toolbar: { control: false },
        disableStickyHeader: { control: "boolean" },
        stickyToolbar: { control: "boolean" },
        hideSkipLink: { control: "boolean" },
        labels: { control: false },
        className: { control: false },
        style: { control: false },
        slotProps: { control: false },
    },
    render: function Render(args: TableStoryArgs) {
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
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);
        const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });

        return (
            <Panel>
                <Table {...args} table={table} />
            </Panel>
        );
    },
} satisfies Meta<typeof Table>;

export default meta;

type Story = StoryObj<Meta<TableStoryArgs>>;

/**
 * The title column has no `size`, so it takes the space that the other columns leave.
 */
export const Default: Story = {};

/**
 * Without rows, the table shows `emptyState` below the header row.
 */
export const Empty: Story = {
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
        }
        const [jobAds] = useState<JobAd[]>([]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
            ]);
        }, []);
        const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });

        return (
            <Panel>
                <Table
                    {...args}
                    table={table}
                    emptyState={
                        <EmptyState
                            icon={<Icon name="search" />}
                            title="No results for “Marketing Lead”"
                            description="Check the spelling or search for another title."
                        />
                    }
                />
            </Panel>
        );
    },
};

/**
 * `actionsColumn` adds a column for the `TableActionsCell` of each row, which `cell` returns.
 */
export const RowMenu: Story = {
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
        }
        const [jobAds] = useState<JobAd[]>([
            { id: "1", title: "Senior UX Designer", location: "Vienna" },
            { id: "2", title: "Frontend Developer", location: "Graz" },
            { id: "3", title: "Product Owner CMS", location: "Linz" },
        ]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
                columnHelper.display({
                    ...actionsColumn(),
                    cell: function JobAdActionsCell({ row }) {
                        const [open, setOpen] = useState(false);
                        return (
                            <TableActionsCell label={`Actions for ${row.original.title}`} open={open} onOpenChange={setOpen}>
                                <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={fn()} />
                                <MenuSeparator />
                                <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={fn()} />
                            </TableActionsCell>
                        );
                    },
                }),
            ]);
        }, []);
        const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });

        return (
            <Panel>
                <Table {...args} table={table} />
            </Panel>
        );
    },
};
