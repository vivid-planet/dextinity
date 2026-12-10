import type { Meta, StoryObj } from "@storybook/react-vite";
import {
    createColumnHelper,
    type PaginationState,
    type RowData,
    type RowSelectionState,
    type SortingState,
    type TableFeatures,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { Panel } from "../../../components/panel/Panel";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { appShellDecorator } from "../../../storybook/appShellDecorator";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { actionsColumn } from "../actionsColumn";
import { selectionColumn } from "../selectionColumn";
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
        loading: { control: "boolean" },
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
 * Shows placeholder rows while the first rows load.
 */
export const Loading: Story = {
    args: { loading: true },
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
            applicants: number;
        }
        const [jobAds] = useState<JobAd[]>([]);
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
};

/**
 * While the table loads its rows again, e.g. of another page, the app keeps passing the current rows in `data`, and Table dims them.
 */
export const Reloading: Story = {
    args: { loading: true },
};

/**
 * The rows start sorted by applicants, from the highest. A click on the title of another column sorts the rows by it: text from A to Z,
 * numbers from the highest first. The next clicks reverse the order and then go back to the order of `data`. `enableSorting: false`
 * keeps the location column from being sorted.
 */
export const Sorting: Story = {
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
        const [sorting, setSorting] = useState<SortingState>([{ id: "applicants", desc: true }]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140, enableSorting: false }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { sorting },
            onSortingChange: setSorting,
        });

        return (
            <Panel>
                <Table {...args} table={table} />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Title" }));

        await expect(canvas.getByRole("columnheader", { name: "Title" })).toHaveAttribute("aria-sort", "ascending");
        await expect(canvas.getByRole("columnheader", { name: "Applicants" })).not.toHaveAttribute("aria-sort");
        await expect(canvas.getAllByRole("row")[3]).toHaveAccessibleName(/^Senior UX Designer/);
        await expect(canvas.queryByRole("button", { name: "Location" })).not.toBeInTheDocument();
    },
};

/**
 * With a page size in `state.pagination`, the table shows the rows page by page, with page controls below them. The checkbox in the
 * header row selects the rows of the current page only.
 */
export const Paging: Story = {
    parameters: { popupRoom: { side: "above" } },
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            applicants: number;
        }
        const [jobAds] = useState<JobAd[]>(() =>
            Array.from({ length: 47 }, (_, index) => ({ id: String(index + 1), title: `Job ad ${index + 1}`, applicants: (index * 7) % 40 })),
        );
        const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
        const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { pagination, rowSelection },
            onPaginationChange: setPagination,
            onRowSelectionChange: setRowSelection,
        });

        return (
            <Panel>
                <Table {...args} table={table} />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select all rows on this page" }));
        await expect(canvas.getByRole("checkbox", { name: "Select all rows on this page" })).toBeChecked();

        await userEvent.click(canvas.getByRole("button", { name: "Page 2" }));

        await expect(canvas.getByRole("row", { name: /Job ad 11\b/ })).toBeVisible();
        await expect(canvas.queryByRole("row", { name: /Job ad 10\b/ })).not.toBeInTheDocument();
        await expect(canvas.getByRole("checkbox", { name: "Select Job ad 11" })).not.toBeChecked();
    },
};

/**
 * A simulated server returns each page after 400 ms. Until then, `loading` is set, and the story keeps passing the rows of the page
 * before, which Table dims.
 */
export const ServerSide: Story = {
    parameters: { popupRoom: { side: "above" } },
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            applicants: number;
        }
        interface JobAdsResult {
            sorting: SortingState;
            pagination: PaginationState;
            jobAds: JobAd[];
            total: number;
        }
        const [sorting, setSorting] = useState<SortingState>([]);
        const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
        const [result, setResult] = useState<JobAdsResult>();
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);

        useEffect(() => {
            async function fetchJobAds(): Promise<JobAdsResult> {
                const allJobAds = Array.from({ length: 47 }, (_, index) => ({
                    id: String(index + 1),
                    title: `Job ad ${index + 1}`,
                    applicants: (index * 7) % 40,
                }));
                await new Promise((resolve) => setTimeout(resolve, 400));
                const [sort] = sorting;
                const sortedJobAds =
                    sort == null
                        ? allJobAds
                        : allJobAds.toSorted((first, second) => {
                              const difference =
                                  sort.id === "title"
                                      ? first.title.localeCompare(second.title, "en", { numeric: true })
                                      : first.applicants - second.applicants;
                              return sort.desc ? -difference : difference;
                          });
                const start = pagination.pageIndex * pagination.pageSize;
                return { sorting, pagination, jobAds: sortedJobAds.slice(start, start + pagination.pageSize), total: allJobAds.length };
            }
            let current = true;
            void fetchJobAds().then((nextResult) => {
                if (current) {
                    setResult(nextResult);
                }
            });
            return () => {
                current = false;
            };
        }, [sorting, pagination]);

        const table = useTable({
            columns,
            data: result?.jobAds ?? [],
            getRowId: (jobAd) => jobAd.id,
            manualSorting: true,
            manualPagination: true,
            rowCount: result?.total,
            state: { sorting, pagination },
            onSortingChange: setSorting,
            onPaginationChange: setPagination,
        });

        return (
            <Panel>
                <Table {...args} table={table} loading={result?.sorting !== sorting || result.pagination !== pagination} />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(await canvas.findByRole("button", { name: "Page 2" }, { timeout: 3000 }));
        await expect(await canvas.findByRole("row", { name: /Job ad 11\b/ }, { timeout: 3000 })).toBeVisible();

        await userEvent.click(canvas.getByRole("button", { name: "Title" }));

        await expect(canvas.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    },
};

/**
 * A column with `actionsColumn()` and a `cell` that returns the row's `TableActionsCell`.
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

/**
 * `selectionColumn` adds a checkbox to each row, and one to the header row that selects all rows of the page or clears them. The page
 * holds the selection in `rowSelection` and shows a `BulkActionBar` while rows are selected.
 */
export const Selection: Story = {
    decorators: [appShellDecorator],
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
        const [rowSelection, setRowSelection] = useState<RowSelectionState>({ "2": true });
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { rowSelection },
            onRowSelectionChange: setRowSelection,
        });

        return (
            <>
                <Panel>
                    <Table {...args} table={table} />
                </Panel>
                <BulkActionBar
                    count={Object.keys(rowSelection).length}
                    onClear={() => setRowSelection({})}
                    actions={[
                        { label: "Publish", icon: <Icon name="check" />, onClick: () => setRowSelection({}) },
                        { label: "Archive", icon: <Icon name="archive" />, onClick: () => setRowSelection({}) },
                    ]}
                />
            </>
        );
    },
    play: async ({ canvas }) => {
        const selectAll = canvas.getByRole("checkbox", { name: "Select all rows on this page" });
        await expect(selectAll).toBePartiallyChecked();

        await userEvent.click(selectAll);
        await waitFor(() => expect(canvas.getByText("3 selected")).toBeVisible());
        await expect(selectAll).toBeChecked();

        await userEvent.click(selectAll);
        await expect(canvas.getByRole("checkbox", { name: "Select Frontend Developer" })).not.toBeChecked();
    },
};
