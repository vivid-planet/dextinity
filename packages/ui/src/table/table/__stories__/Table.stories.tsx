import type { Meta, StoryObj } from "@storybook/react-vite";
import {
    type ColumnFiltersState,
    type ColumnVisibilityState,
    createColumnHelper,
    functionalUpdate,
    type PaginationState,
    type RowData,
    type RowSelectionState,
    type SortingState,
    type TableFeatures,
    type Updater,
} from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { Panel } from "../../../components/panel/Panel";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { appShellDecorator } from "../../../storybook/appShellDecorator";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { actionsColumn } from "../actionsColumn";
import { reorderColumn } from "../reorderColumn";
import { selectionColumn } from "../selectionColumn";
import { Table, type TableProps } from "../Table";
import { TableColumnsButton } from "../TableColumnsButton";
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
        onRowMove: { control: false },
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
 * Without rows, the table shows only `emptyState`, without the header row.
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
 * The rows start sorted by location. A click with Shift on Applicants sorts the job ads of each location by applicants.
 */
export const SortingByTwoColumns: Story = {
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
            applicants: number;
        }
        const [jobAds] = useState<JobAd[]>([
            { id: "1", title: "Senior UX Designer", location: "Vienna", applicants: 12 },
            { id: "2", title: "Frontend Developer", location: "Graz", applicants: 8 },
            { id: "3", title: "Product Owner CMS", location: "Vienna", applicants: 4 },
            { id: "4", title: "Backend Developer", location: "Graz", applicants: 31 },
            { id: "5", title: "Content Strategist", location: "Vienna", applicants: 27 },
        ]);
        const [sorting, setSorting] = useState<SortingState>([{ id: "location", desc: false }]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 140, meta: { align: "end" } }),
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
        const user = userEvent.setup();
        await user.keyboard("{Shift>}");
        await user.click(canvas.getByRole("button", { name: "Applicants" }));
        await user.keyboard("{/Shift}");

        const rows = canvas.getAllByRole("row");
        await expect(rows[1]).toHaveAccessibleName(/^Backend Developer/);
        await expect(rows[2]).toHaveAccessibleName(/^Frontend Developer/);
        await expect(rows[3]).toHaveAccessibleName(/^Content Strategist/);
        await expect(within(canvas.getByRole("columnheader", { name: /^Location/ })).getByText("1")).toBeVisible();
        await expect(within(canvas.getByRole("columnheader", { name: /^Applicants/ })).getByText("2")).toBeVisible();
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

export const Filtering: Story = {
    decorators: [appShellDecorator],
    parameters: { popupRoom: { side: "above" } },
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            location: string;
        }
        const locations = ["Vienna", "Graz", "Linz"];
        const [jobAds] = useState<JobAd[]>(() =>
            Array.from({ length: 47 }, (_, index) => ({
                id: String(index + 1),
                title: `Job ad ${index + 1}`,
                location: locations[index % locations.length],
            })),
        );
        const [globalFilter, setGlobalFilter] = useState("");
        const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
        const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
        const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("location", { header: "Location", size: 140, enableGlobalFilter: false, filterFn: "equals" }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { globalFilter, columnFilters, rowSelection, pagination },
            onGlobalFilterChange: setGlobalFilter,
            onColumnFiltersChange: setColumnFilters,
            onRowSelectionChange: setRowSelection,
            onPaginationChange: setPagination,
        });
        const locationColumn = table.getColumn("location");

        return (
            <>
                <Panel>
                    <Table
                        {...args}
                        table={table}
                        toolbar={
                            <FilterBar
                                searchValue={globalFilter}
                                onSearchChange={(value) => table.setGlobalFilter(value)}
                                resultCount={table.getRowCount()}
                            >
                                {locations.map((location) => {
                                    const selected = locationColumn?.getFilterValue() === location;
                                    return (
                                        <FilterChip
                                            key={location}
                                            selected={selected}
                                            onClick={() => locationColumn?.setFilterValue(selected ? undefined : location)}
                                            count={locationColumn?.getFacetedUniqueValues().get(location) ?? 0}
                                        >
                                            {location}
                                        </FilterChip>
                                    );
                                })}
                            </FilterBar>
                        }
                    />
                </Panel>
                <BulkActionBar
                    count={Object.keys(rowSelection).length}
                    onClear={() => setRowSelection({})}
                    actions={[{ label: "Archive", icon: <Icon name="archive" />, onClick: () => setRowSelection({}) }]}
                />
            </>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select Job ad 1" }));
        await expect(canvas.getByRole("checkbox", { name: "Select Job ad 1" })).toBeChecked();
        await userEvent.type(canvas.getByRole("searchbox", { name: "Search" }), "Job ad 1");

        await expect(canvas.getByRole("checkbox", { name: "Select Job ad 1" })).not.toBeChecked();

        await userEvent.click(canvas.getByRole("checkbox", { name: "Select Job ad 1" }));
        await expect(canvas.getByRole("checkbox", { name: "Select Job ad 1" })).toBeChecked();
        await userEvent.click(canvas.getByRole("button", { name: /^Vienna/ }));

        await expect(canvas.getByRole("checkbox", { name: "Select Job ad 1" })).not.toBeChecked();
    },
};

export const ColumnVisibility: Story = {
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
        const [globalFilter, setGlobalFilter] = useState("");
        const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({ applicants: false });
        const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
        const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
                columnHelper.accessor("title", { header: "Title", minSize: 200, enableHiding: false }),
                columnHelper.accessor("location", { header: "Location", size: 140 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
                columnHelper.display({
                    ...actionsColumn(),
                    cell: function JobAdActionsCell({ row }) {
                        const [open, setOpen] = useState(false);
                        return (
                            <TableActionsCell label={`Actions for ${row.original.title}`} open={open} onOpenChange={setOpen}>
                                <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={fn()} />
                            </TableActionsCell>
                        );
                    },
                }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            state: { globalFilter, columnVisibility, rowSelection },
            onGlobalFilterChange: setGlobalFilter,
            onColumnVisibilityChange: setColumnVisibility,
            onRowSelectionChange: setRowSelection,
        });

        return (
            <Panel>
                <Table
                    {...args}
                    table={table}
                    toolbar={
                        <FilterBar
                            searchValue={globalFilter}
                            onSearchChange={(value) => table.setGlobalFilter(value)}
                            actions={<TableColumnsButton table={table} open={columnsMenuOpen} onOpenChange={setColumnsMenuOpen} />}
                        />
                    }
                />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Columns" }));

        const items = await screen.findAllByRole("menuitemcheckbox");
        await expect(items.map((item) => item.textContent)).toStrictEqual(["Location", "Applicants"]);

        await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Applicants" }));
        await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Location" }));

        await expect(canvas.getByRole("columnheader", { name: "Applicants" })).toBeVisible();
        await expect(canvas.queryByRole("columnheader", { name: "Location" })).not.toBeInTheDocument();
        await expect(canvas.queryByRole("cell", { name: "Vienna" })).not.toBeInTheDocument();
    },
};

/**
 * A simulated server sorts, searches, and pages the rows, and returns each page after 400 ms. Until then, `loading` is set, and the
 * story keeps passing the rows of the page before, which Table dims.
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
            globalFilter: string;
            sorting: SortingState;
            pagination: PaginationState;
            jobAds: JobAd[];
            total: number;
        }
        const [globalFilter, setGlobalFilter] = useState("");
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
                const matchingJobAds = allJobAds.filter((jobAd) => jobAd.title.toLowerCase().includes(globalFilter.toLowerCase()));
                const sortedJobAds = matchingJobAds.toSorted((first, second) => {
                    for (const sort of sorting) {
                        const difference =
                            sort.id === "title"
                                ? first.title.localeCompare(second.title, "en", { numeric: true })
                                : first.applicants - second.applicants;
                        if (difference !== 0) {
                            return sort.desc ? -difference : difference;
                        }
                    }
                    return 0;
                });
                const start = pagination.pageIndex * pagination.pageSize;
                return {
                    globalFilter,
                    sorting,
                    pagination,
                    jobAds: sortedJobAds.slice(start, start + pagination.pageSize),
                    total: matchingJobAds.length,
                };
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
        }, [globalFilter, sorting, pagination]);

        const table = useTable({
            columns,
            data: result?.jobAds ?? [],
            getRowId: (jobAd) => jobAd.id,
            manualSorting: true,
            manualFiltering: true,
            manualPagination: true,
            rowCount: result?.total,
            state: { globalFilter, sorting, pagination },
            onGlobalFilterChange: setGlobalFilter,
            onSortingChange: setSorting,
            onPaginationChange: setPagination,
        });

        return (
            <Panel>
                <Table
                    {...args}
                    table={table}
                    toolbar={<FilterBar searchValue={globalFilter} onSearchChange={(value) => table.setGlobalFilter(value)} />}
                    loading={result?.globalFilter !== globalFilter || result.sorting !== sorting || result.pagination !== pagination}
                />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(await canvas.findByRole("button", { name: "Page 2" }, { timeout: 3000 }));
        await expect(await canvas.findByRole("row", { name: /Job ad 11\b/ }, { timeout: 3000 })).toBeVisible();

        await userEvent.click(canvas.getByRole("button", { name: "Title" }));

        await expect(canvas.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");

        await userEvent.click(canvas.getByRole("button", { name: "Page 2" }));
        await expect(canvas.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
        await userEvent.type(canvas.getByRole("searchbox", { name: "Search" }), "1");

        await expect(canvas.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    },
};

/**
 * The page, the sorting, and the search are kept in the URL, here in a `URLSearchParams` state in place of the app's router. A click
 * on a column title sorts and then goes back to the first page, in two changes in the same event. So each change starts from the URL
 * of the change before it, not from the URL of the render, and the second change replaces the history entry of the first, so that Back
 * undoes the whole click. Each typed character of the search replaces the history entry too. `autoResetPageIndex: false` keeps the
 * table on the page from the URL when Back restores the sorting. Validate the values from the URL before sending them to a server.
 */
export const StateInUrl: Story = {
    parameters: { popupRoom: { side: "above" } },
    render: function Render(args: TableStoryArgs) {
        interface JobAd {
            id: string;
            title: string;
            applicants: number;
        }
        const [jobAds] = useState<JobAd[]>(() =>
            Array.from({ length: 47 }, (_, index) => ({ id: String(index + 1), title: `Job ad ${47 - index}`, applicants: (index * 7) % 40 })),
        );
        const [search, setSearch] = useState(() => new URLSearchParams("page=2"));
        const [backStack, setBackStack] = useState<URLSearchParams[]>([]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
            return columnHelper.columns([
                columnHelper.accessor("title", { header: "Title", minSize: 200 }),
                columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
            ]);
        }, []);

        function navigate(next: URLSearchParams, { replace }: { replace: boolean }) {
            if (!replace) {
                setBackStack((previous) => [...previous, search]);
            }
            setSearch(next);
        }

        function goBack() {
            const previous = backStack.at(-1);
            if (previous) {
                setSearch(previous);
                setBackStack(backStack.slice(0, -1));
            }
        }

        function sortingOf(search: URLSearchParams): SortingState {
            return search.getAll("sort").map((value) => {
                const [id, direction] = value.split(":");
                return { id, desc: direction === "desc" };
            });
        }

        function positiveIntegerOf(value: string | null, fallback: number) {
            const number = Number(value);
            return Number.isInteger(number) && number > 0 ? number : fallback;
        }

        function paginationOf(search: URLSearchParams): PaginationState {
            return { pageIndex: positiveIntegerOf(search.get("page"), 1) - 1, pageSize: positiveIntegerOf(search.get("pageSize"), 10) };
        }

        let latestSearch = search;

        function change<TValue>(
            read: (search: URLSearchParams) => TValue,
            write: (next: URLSearchParams, value: TValue) => void,
            { replaceHistory = false } = {},
        ) {
            return (updater: Updater<TValue>) => {
                const next = new URLSearchParams(latestSearch);
                write(next, functionalUpdate(updater, read(latestSearch)));
                if (next.toString() !== latestSearch.toString()) {
                    navigate(next, { replace: replaceHistory || latestSearch !== search });
                    latestSearch = next;
                }
            };
        }

        const globalFilter = search.get("q") ?? "";
        const table = useTable({
            columns,
            data: jobAds,
            getRowId: (jobAd) => jobAd.id,
            autoResetPageIndex: false,
            state: { sorting: sortingOf(search), pagination: paginationOf(search), globalFilter },
            onSortingChange: change(sortingOf, (next, sorting) => {
                next.delete("sort");
                for (const { id, desc } of sorting) {
                    next.append("sort", `${id}:${desc ? "desc" : "asc"}`);
                }
            }),
            onPaginationChange: change(paginationOf, (next, { pageIndex, pageSize }) => {
                next.set("page", String(pageIndex + 1));
                next.set("pageSize", String(pageSize));
            }),
            onGlobalFilterChange: change(
                (search) => search.get("q") ?? "",
                (next, query: string) => (query === "" ? next.delete("q") : next.set("q", query)),
                { replaceHistory: true },
            ),
        });

        return (
            <Panel>
                <Table
                    {...args}
                    table={table}
                    toolbar={
                        <FilterBar
                            searchValue={globalFilter}
                            onSearchChange={(value) => table.setGlobalFilter(value)}
                            actions={
                                <Button variant="outlined" onClick={goBack} disabled={backStack.length === 0}>
                                    Back
                                </Button>
                            }
                        />
                    }
                />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Title" }));

        await expect(canvas.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
        await expect(canvas.getAllByRole("row")[1]).toHaveAccessibleName(/^Job ad 1\b/);

        await userEvent.click(canvas.getByRole("button", { name: "Back" }));

        await expect(canvas.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
        await expect(canvas.getAllByRole("row")[1]).toHaveAccessibleName(/^Job ad 37\b/);
        await expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled();

        await userEvent.type(canvas.getByRole("searchbox", { name: "Search" }), "12");

        await expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled();
    },
};

/**
 * For a server that doesn't count its rows, leave out `rowCount` and set `pageCount` to `-1` until the last page.
 */
export const UnknownTotal: Story = {
    parameters: { popupRoom: { side: "above" } },
    render: function Render(args: TableStoryArgs) {
        interface ChangeLogEntry {
            id: string;
            change: string;
            author: string;
        }
        interface ChangeLogPage {
            pagination: PaginationState;
            entries: ChangeLogEntry[];
            hasNextPage: boolean;
        }
        const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
        const [result, setResult] = useState<ChangeLogPage>();
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, ChangeLogEntry>();
            return columnHelper.columns([
                columnHelper.accessor("change", { header: "Change", minSize: 200 }),
                columnHelper.accessor("author", { header: "Author", size: 160 }),
            ]);
        }, []);

        useEffect(() => {
            async function fetchChangeLog(): Promise<ChangeLogPage> {
                const allEntries = Array.from({ length: 63 }, (_, index) => ({
                    id: String(index + 1),
                    change: `Change ${index + 1}`,
                    author: ["Anna Berger", "Jonas Huber", "Lena Wagner"][index % 3],
                }));
                await new Promise((resolve) => setTimeout(resolve, 400));
                const start = pagination.pageIndex * pagination.pageSize;
                const end = start + pagination.pageSize;
                return { pagination, entries: allEntries.slice(start, end), hasNextPage: end < allEntries.length };
            }
            let current = true;
            void fetchChangeLog().then((nextResult) => {
                if (current) {
                    setResult(nextResult);
                }
            });
            return () => {
                current = false;
            };
        }, [pagination]);

        const table = useTable({
            columns,
            data: result?.entries ?? [],
            getRowId: (entry) => entry.id,
            manualPagination: true,
            pageCount: result?.hasNextPage ? -1 : pagination.pageIndex + 1,
            state: { pagination },
            onPaginationChange: setPagination,
        });

        return (
            <Panel>
                <Table {...args} aria-label="Change log" table={table} loading={result?.pagination !== pagination} />
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        await userEvent.click(await canvas.findByRole("button", { name: "Next page" }, { timeout: 3000 }));
        await expect(await canvas.findByRole("row", { name: /Change 26\b/ }, { timeout: 3000 })).toBeVisible();
        await userEvent.dblClick(canvas.getByRole("button", { name: "Next page" }));

        await expect(await canvas.findByRole("row", { name: /Change 51\b/ }, { timeout: 3000 })).toBeVisible();
        await expect(canvas.getByText("51–63")).toBeVisible();
        const nextPageButton = canvas.getByRole("button", { name: "Next page" });
        await expect(nextPageButton).toHaveAttribute("aria-disabled", "true");
        await expect(nextPageButton).toHaveFocus();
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
 * `selectionColumn` adds a checkbox to each row, and one to the header row that selects all rows of the page or clears them. Shift+click
 * or Shift+Space selects a range of rows. The page holds the selection in `rowSelection` and shows a `BulkActionBar` while rows are
 * selected.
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
            { id: "4", title: "Content Strategist", location: "Salzburg" },
            { id: "5", title: "DevOps Engineer", location: "Remote" },
            { id: "6", title: "QA Engineer", location: "Vienna" },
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
        await waitFor(() => expect(canvas.getByText("6 selected")).toBeVisible());
        await expect(selectAll).toBeChecked();

        await userEvent.click(selectAll);
        await expect(canvas.getByRole("checkbox", { name: "Select Frontend Developer" })).not.toBeChecked();

        const user = userEvent.setup();
        await user.click(canvas.getByRole("checkbox", { name: "Select Frontend Developer" }));
        await user.keyboard("{Shift>}");
        await user.click(canvas.getByRole("checkbox", { name: "Select DevOps Engineer" }));
        await user.keyboard("{/Shift}");

        await waitFor(() => expect(canvas.getByText("4 selected")).toBeVisible());
        await expect(canvas.getByRole("checkbox", { name: "Select Product Owner CMS" })).toBeChecked();

        await user.click(canvas.getByRole("button", { name: "Clear selection" }));
        canvas.getByRole("checkbox", { name: "Select Senior UX Designer" }).focus();
        await user.keyboard("[Space]");
        await user.tab();
        await user.tab();
        await user.keyboard("{Shift>}[Space]{/Shift}");

        await waitFor(() => expect(canvas.getByText("3 selected")).toBeVisible());
        await expect(canvas.getByRole("checkbox", { name: "Select Frontend Developer" })).toBeChecked();
    },
};

function namesOf(table: HTMLElement) {
    return within(table)
        .getAllByRole("row")
        .slice(1)
        .map((row) => within(row).getAllByRole("cell")[1].textContent);
}

/**
 * `reorderColumn` adds a handle to each row that moves the row, like the categories of a shop, whose order the site shows. Drag the
 * handle, or press Space on it, move the row with the arrow keys, and drop it with Space; Escape puts it back. The page moves the item
 * in `data` in `onRowMove` and offers Undo. While the table is sorted by a column, e.g. after a click on "Name", the handles are
 * disabled and say that the sorting has to be cleared first.
 */
export const RowReordering: Story = {
    args: { onRowMove: fn() },
    render: function Render(args: TableStoryArgs) {
        interface Category {
            id: string;
            name: string;
            products: number;
        }
        const [categories, setCategories] = useState<Category[]>([
            { id: "shoes", name: "Shoes", products: 48 },
            { id: "shirts", name: "Shirts", products: 112 },
            { id: "jackets", name: "Jackets", products: 23 },
            { id: "bags", name: "Bags", products: 31 },
        ]);
        const [sorting, setSorting] = useState<SortingState>([]);
        const columns = useMemo(() => {
            const columnHelper = createColumnHelper<DefaultTableFeatures, Category>();
            return columnHelper.columns([
                columnHelper.display(reorderColumn({ getRowName: (row) => row.original.name })),
                columnHelper.accessor("name", { header: "Name", minSize: 200 }),
                columnHelper.accessor("products", { header: "Products", size: 120, meta: { align: "end" } }),
            ]);
        }, []);
        const table = useTable({
            columns,
            data: categories,
            getRowId: (category) => category.id,
            state: { sorting },
            onSortingChange: setSorting,
        });
        const { toasts, add, dismiss } = useToasts();
        const { perform } = useUndoToast({ addToast: add });

        return (
            <>
                <Panel>
                    <Table
                        {...args}
                        aria-label="Categories"
                        table={table}
                        onRowMove={(move) => {
                            args.onRowMove?.(move);
                            const previous = categories;
                            const next = [...categories];
                            next.splice(move.toIndex, 0, ...next.splice(move.fromIndex, 1));
                            perform({
                                run: () => setCategories(next),
                                undo: () => setCategories(previous),
                                message: `“${categories[move.fromIndex].name}” moved`,
                                icon: <Icon name="move" />,
                            });
                        }}
                    />
                </Panel>
                <ToastViewport toasts={toasts} onDismiss={dismiss} />
            </>
        );
    },
    play: async ({ args, canvas }) => {
        const table = canvas.getByRole("table", { name: "Categories" });

        canvas.getByRole("button", { name: "Move Shoes" }).focus();
        await userEvent.keyboard(" ");
        await waitFor(() => expect(canvas.getByText(/^Shoes picked up, position 1 of 4/)).toBeInTheDocument());
        await userEvent.keyboard("{ArrowDown}{ArrowDown}");
        await waitFor(() => expect(canvas.getByText("Shoes, position 3 of 4")).toBeInTheDocument());
        await expect(within(table).getAllByRole("row")[3]).toHaveAttribute("data-drop", "after");
        await userEvent.keyboard(" ");

        await waitFor(() => expect(namesOf(table)).toStrictEqual(["Shirts", "Jackets", "Shoes", "Bags"]));
        await expect(args.onRowMove).toHaveBeenLastCalledWith({ rowId: "shoes", fromIndex: 0, toIndex: 2 });
        await expect(canvas.getByText("Shoes dropped at position 3 of 4")).toBeInTheDocument();
        await waitFor(() => expect(canvas.getByRole("button", { name: "Move Shoes" })).toHaveFocus());

        // Escape puts a picked-up row back
        await userEvent.keyboard(" {ArrowUp}{Escape}");
        await waitFor(() => expect(canvas.getByText("Moving Shoes canceled")).toBeInTheDocument());
        await expect(args.onRowMove).toHaveBeenCalledTimes(1);
        await expect(namesOf(table)).toStrictEqual(["Shirts", "Jackets", "Shoes", "Bags"]);

        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await waitFor(() => expect(namesOf(table)).toStrictEqual(["Shoes", "Shirts", "Jackets", "Bags"]));

        // With ids from the items, the focus follows the moved row, so the next keyboard move moves it again
        canvas.getByRole("button", { name: "Move Shirts" }).focus();
        await userEvent.keyboard(" {ArrowDown} ");
        await waitFor(() => expect(namesOf(table)).toStrictEqual(["Shoes", "Jackets", "Shirts", "Bags"]));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Move Shirts" })).toHaveFocus());
        await userEvent.keyboard(" {Home} ");
        await waitFor(() => expect(namesOf(table)).toStrictEqual(["Shirts", "Shoes", "Jackets", "Bags"]));
        await expect(args.onRowMove).toHaveBeenLastCalledWith({ rowId: "shirts", fromIndex: 2, toIndex: 0 });

        // Sorting by a column disables the handles
        await userEvent.click(canvas.getByRole("button", { name: "Name" }));
        const handle = canvas.getByRole("button", { name: "Move Shoes" });
        await expect(handle).toHaveAttribute("aria-disabled", "true");
        await expect(handle).toHaveAccessibleDescription("To move rows, clear the sorting");
        handle.focus();
        await userEvent.keyboard(" ");
        await expect(handle).not.toHaveAttribute("aria-pressed");
    },
};

/**
 * A row dragged by its handle shows a line where it lands, and moves there when dropped.
 */
export const RowReorderingByDragging: Story = {
    args: { onRowMove: fn() },
    render: RowReordering.render,
    play: async ({ args, canvas }) => {
        const table = canvas.getByRole("table", { name: "Categories" });
        const rows = () => within(table).getAllByRole("row").slice(1);
        const dataTransfer = new DataTransfer();

        fireEvent.dragStart(canvas.getByRole("button", { name: "Move Bags" }), { dataTransfer });
        const target = rows()[1];
        const rect = target.getBoundingClientRect();
        fireEvent.dragOver(target, { dataTransfer, clientX: rect.left + 10, clientY: rect.top + 2 });
        await waitFor(() => expect(target).toHaveAttribute("data-drop", "before"));
        await expect(rows()[3]).toHaveAttribute("data-dragging");
        fireEvent.drop(target, { dataTransfer, clientX: rect.left + 10, clientY: rect.top + 2 });

        await waitFor(() => expect(namesOf(table)).toStrictEqual(["Shoes", "Bags", "Shirts", "Jackets"]));
        await expect(args.onRowMove).toHaveBeenLastCalledWith({ rowId: "bags", fromIndex: 3, toIndex: 1 });
        await expect(target).not.toHaveAttribute("data-drop");
    },
};
