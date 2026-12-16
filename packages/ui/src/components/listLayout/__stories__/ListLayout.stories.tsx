import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ColumnFiltersState, createColumnHelper, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { clickTopmostAt } from "../../../storybook/clickTopmostAt";
import { PageTypeShell, StructureFrame, StructureRegion } from "../../../storybook/pageTypes/PageTypeShell";
import { PatternLegend, PatternPage, PatternRules, PatternSection, PatternUses } from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { actionsColumn } from "../../../table/table/actionsColumn";
import { selectionColumn } from "../../../table/table/selectionColumn";
import { Table } from "../../../table/table/Table";
import { TableColumnsButton } from "../../../table/table/TableColumnsButton";
import { useStoredTableSettings } from "../../../table/table/useStoredTableSettings";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { BulkActionBar } from "../../bulkActionBar/BulkActionBar";
import { Button } from "../../button/Button";
import { EmptyState } from "../../emptyState/EmptyState";
import { FilterBar } from "../../filterBar/FilterBar";
import { FilterChip } from "../../filterChip/FilterChip";
import { Icon } from "../../icon/Icon";
import { MenuItem } from "../../menu/MenuItem";
import { MenuSeparator } from "../../menu/MenuSeparator";
import { PageHeader } from "../../pageHeader/PageHeader";
import { StatusIndicator } from "../../statusIndicator/StatusIndicator";
import { TableActionsCell } from "../../table/TableActionsCell";
import { TableRowLink } from "../../table/TableRowLink";
import { ListLayout } from "../ListLayout";
import styles from "./ListLayout.stories.module.scss";

type JobStatus = "published" | "unpublished" | "archived";

interface Job {
    id: string;
    title: string;
    location: string;
    department: string;
    status: JobStatus;
    updated: string;
}

const titles = ["Senior UX Designer", "Frontend Developer", "Product Owner CMS", "Content Strategist", "DevOps Engineer", "QA Engineer"];
const locations = ["Vienna", "Graz", "Linz", "Salzburg", "Remote"];
const departments = ["Design", "Engineering", "Product", "Marketing"];
const statuses: JobStatus[] = ["published", "published", "unpublished", "published", "archived"];
const updated = ["12 min ago", "1 h ago", "Yesterday", "2 days ago", "Last week"];

const jobs: Job[] = Array.from({ length: 47 }, (_, index) => ({
    id: `job-${index + 1}`,
    title: index < titles.length ? titles[index] : `${titles[index % titles.length]} ${Math.floor(index / titles.length) + 1}`,
    location: locations[index % locations.length],
    department: departments[index % departments.length],
    status: statuses[index % statuses.length],
    updated: updated[index % updated.length],
}));

const statusFilters: { value: JobStatus | undefined; label: string }[] = [
    { value: undefined, label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

function JobAdActionsCell({ job }: { job: Job }) {
    const [open, setOpen] = useState(false);
    return (
        <TableActionsCell label={`Actions for ${job.title}`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Edit" icon={<Icon name="edit" />} />
            <MenuItem label="Duplicate" icon={<Icon name="copy" />} />
            <MenuSeparator />
            <MenuItem label="Archive" icon={<Icon name="archive" />} />
        </TableActionsCell>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, Job>();
const columns = columnHelper.columns([
    columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
    columnHelper.accessor("title", {
        header: "Title",
        minSize: 200,
        enableHiding: false,
        cell: ({ row, getValue }) => (
            <TableRowLink href={`#${row.id}`} className={styles.title}>
                {getValue()}
            </TableRowLink>
        ),
    }),
    columnHelper.accessor("location", { header: "Location", size: 120, cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span> }),
    columnHelper.accessor("department", {
        header: "Department",
        size: 130,
        enableGlobalFilter: false,
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.accessor("updated", {
        header: "Updated",
        size: 120,
        enableSorting: false,
        enableGlobalFilter: false,
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.accessor("status", {
        header: "Status",
        size: 140,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ getValue }) => <StatusIndicator status={getValue()} />,
    }),
    columnHelper.display({ ...actionsColumn(), cell: ({ row }) => <JobAdActionsCell job={row.original} /> }),
]);

interface JobAdsPageProps {
    storageKey: string;
    stickyHeader?: boolean;
    pageSize?: number;
}

function JobAdsPage({ storageKey, stickyHeader, pageSize = 10 }: JobAdsPageProps) {
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [sorting, setSorting] = useState<SortingState>([{ id: "title", desc: false }]);
    const [pageIndex, setPageIndex] = useState(0);
    const { pagination, onPaginationChange, columnVisibility, onColumnVisibilityChange } = useStoredTableSettings(storageKey, {
        pageSize,
        pageIndex,
        onPageIndexChange: setPageIndex,
    });

    const table = useTable({
        columns,
        data: jobs,
        getRowId: (job) => job.id,
        state: { globalFilter, columnFilters, columnVisibility, rowSelection, sorting, pagination },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onPaginationChange,
    });

    const statusColumn = table.getColumn("status");

    function resetFilters() {
        table.setGlobalFilter("");
        table.resetColumnFilters(true);
    }

    return (
        <ListLayout
            stickyHeader={stickyHeader}
            header={
                <PageHeader
                    eyebrow="Content · Careers"
                    title="Job ads"
                    subtitle={`${jobs.length} job ads in Austria · German`}
                    secondaryActions={[{ label: "Export", icon: <Icon name="download" /> }]}
                    primaryAction={{ label: "New job ad", icon: <Icon name="plus" /> }}
                />
            }
            toolbar={
                <FilterBar
                    searchValue={globalFilter}
                    onSearchChange={(value) => table.setGlobalFilter(value)}
                    resultCount={table.getRowCount()}
                    actions={<TableColumnsButton table={table} open={columnsMenuOpen} onOpenChange={setColumnsMenuOpen} />}
                >
                    {statusFilters.map((filter) => (
                        <FilterChip
                            key={filter.label}
                            selected={statusColumn?.getFilterValue() === filter.value}
                            onClick={() => statusColumn?.setFilterValue(filter.value)}
                            count={
                                filter.value == null
                                    ? statusColumn?.getFacetedRowModel().rows.length
                                    : (statusColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                            }
                            startAdornment={filter.value == null ? undefined : <StatusIndicator status={filter.value} decorative />}
                        >
                            {filter.label}
                        </FilterChip>
                    ))}
                </FilterBar>
            }
        >
            <Table
                aria-label="Job ads"
                table={table}
                emptyState={
                    <EmptyState
                        icon={<Icon name="search" />}
                        title={`No matches for “${globalFilter}”`}
                        description="Check the spelling or reset the filters."
                        actions={
                            <Button variant="outlined" color="secondary" size="small" onClick={resetFilters}>
                                Reset filters
                            </Button>
                        }
                    />
                }
            />
            <BulkActionBar
                count={Object.keys(rowSelection).length}
                onClear={() => setRowSelection({})}
                actions={[
                    { label: "Publish", icon: <Icon name="check" />, onClick: () => setRowSelection({}) },
                    { label: "Archive", icon: <Icon name="archive" />, onClick: () => setRowSelection({}) },
                ]}
            />
        </ListLayout>
    );
}

const meta = {
    component: ListLayout,
    title: "Page types/List",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "Structured content of one type as a table: the page header with scope, count, and primary action; a toolbar with search, status filters, more filters, and a menu of the columns; the table with selection, sorting by one or more columns, row menu, and paging. A row opens the edit page; with a selection, the bulk action bar appears above the paging.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        header: null,
        children: null,
    },
    argTypes: {
        header: { control: false },
        stickyHeader: { control: "boolean" },
        toolbar: { control: false },
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof ListLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The job ads of the career portal inside the app frame, in a `Table` with `selectionColumn`, a `TableRowLink` in the title cell,
 * and `actionsColumn`. `useTable` searches, filters, sorts, and pages the rows; the `FilterBar` and the `BulkActionBar` are page code. A
 * change of the search or a filter clears the selection and goes back to the first page. A click with Shift on a second column title,
 * e.g. Status after Department, sorts the rows by both columns. `useStoredTableSettings` keeps the page size and the hidden columns after
 * a reload.
 *
 * **Rules**
 *
 * - Do: one list per content type; remember the paging setting per table.
 * - Don't: edit in the row; show more than seven columns.
 */
export const Default: Story = {
    render: ({ stickyHeader }) => (
        <PageTypeShell currentId="job-ads">
            <JobAdsPage storageKey="listLayoutDefault" stickyHeader={stickyHeader} />
        </PageTypeShell>
    ),
};

/**
 * `stickyHeader` keeps the page header with the primary action in view on long lists. The table's header row sticks below it.
 * Scroll the page to see both stay in view.
 */
export const StickyHeader: Story = {
    args: { stickyHeader: true },
    render: ({ stickyHeader }) => (
        <PageTypeShell currentId="job-ads">
            <JobAdsPage storageKey="listLayoutStickyHeader" stickyHeader={stickyHeader} pageSize={50} />
        </PageTypeShell>
    ),
};

/**
 * Filtering the list and selecting a row with a click next to its checkbox: the bulk action bar appears above the paging.
 */
export const FilterAndSelect: Story = {
    render: () => (
        <PageTypeShell currentId="job-ads">
            <JobAdsPage storageKey="listLayoutFilterAndSelect" />
        </PageTypeShell>
    ),
    play: async ({ canvas }) => {
        const grid = canvas.getByRole("table", { name: "Job ads" });
        await userEvent.click(canvas.getByRole("button", { name: /^Archived/ }));
        await expect(within(grid).getAllByRole("row")).toHaveLength(10);
        const followLink = fn((event: Event) => event.preventDefault());
        within(grid).getByRole("link", { name: "DevOps Engineer" }).addEventListener("click", followLink);
        await clickTopmostAt(within(grid).getByRole("cell", { name: "Select DevOps Engineer" }), { x: 4, y: 4 });
        await expect(followLink).not.toHaveBeenCalled();
        await waitFor(() => expect(canvas.getByRole("button", { name: "Archive" })).toBeVisible());
        await userEvent.click(canvas.getByRole("button", { name: /^Archived/ }));

        await expect(within(grid).getByRole("checkbox", { name: "Select DevOps Engineer" })).toBeChecked();
    },
};

/**
 * The regions of the list page and the draft's rules.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection title="Structure">
                <div className={styles.structure}>
                    <StructureFrame>
                        <ListLayout
                            className={styles.structureLayout}
                            header={<StructureRegion number={1} label="Page header · New button" variant="dashed" />}
                            toolbar={<StructureRegion number={2} label="Search · filter chips · more filters" />}
                        >
                            <div className={styles.structureContent}>
                                <StructureRegion number={3} label="Table" variant="accent" />
                                <StructureRegion number={4} label="Footer · paging" />
                            </div>
                        </ListLayout>
                    </StructureFrame>
                    <PatternLegend
                        items={[
                            { title: "Page header", description: "Scope, count, primary action." },
                            { title: "Toolbar", description: "Search (/), status filters, more filters, columns, export." },
                            { title: "Table", description: "Selection, sorting by one or more columns, row menu. A row opens the edit page." },
                            { title: "Footer", description: "Per page, pages. The bulk action bar appears above it with a selection." },
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternUses pages={["Tables & paging", "Selection & toggles", "Form fields"]} />
            <PatternRules
                dos={["One list per content type.", "Remember the paging setting per table."]}
                donts={["Editing in the row.", "More than seven visible columns."]}
            />
        </PatternPage>
    ),
};
