import {
    type ColumnFiltersState,
    constructFilterFn,
    createColumnHelper,
    filterFn_includesString,
    type PaginationState,
    type Row,
    type RowSelectionState,
    type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";

import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { Chip } from "../../../components/chip/Chip";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { MenuItem } from "../../../components/menu/MenuItem";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { actionsColumn } from "../../../table/table/actionsColumn";
import { selectionColumn } from "../../../table/table/selectionColumn";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import styles from "./cmsPrototype.module.scss";
import { type Redirect, useCmsSite } from "./CmsSiteContext";
import { useCmsAccess } from "./users/CmsAccessContext";
import { formatSite } from "./users/contentScope";

const typeLabels: Record<Redirect["type"], string> = { automatic: "Automatic", manual: "Manual" };

const includesTrimmedString = constructFilterFn({
    ...filterFn_includesString,
    resolveFilterValue: (value) => String(value).trim().toLowerCase(),
});

const typeFilters: { value: Redirect["type"] | undefined; label: string }[] = [
    { value: undefined, label: "All" },
    { value: "automatic", label: typeLabels.automatic },
    { value: "manual", label: typeLabels.manual },
];

const todayTime = Date.now();

// Redirects that moving a page creates say "Today" instead of a date
function createdTime(redirect: Redirect) {
    return redirect.created === "Today" ? todayTime : Date.parse(redirect.created);
}

function RedirectActionsCell({ row }: { row: Row<DefaultTableFeatures, Redirect> }) {
    const { setRedirects } = useCmsSite();
    const [open, setOpen] = useState(false);
    return (
        <TableActionsCell label={`Actions for the redirect from “${row.original.source}”`} open={open} onOpenChange={setOpen}>
            <MenuItem
                label="Delete"
                icon={<Icon name="trash" />}
                color="error"
                onClick={() => {
                    row.toggleSelected(false);
                    setRedirects((current) => current.filter((redirect) => redirect.id !== row.id));
                }}
            />
        </TableActionsCell>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, Redirect>();
const columns = columnHelper.columns([
    columnHelper.display(selectionColumn({ getLabel: (row) => `Select the redirect from “${row.original.source}”` })),
    columnHelper.accessor("source", {
        header: "Source",
        minSize: 160,
        cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span>,
    }),
    columnHelper.accessor("target", {
        header: "Target",
        minSize: 160,
        cell: ({ getValue }) => <span className={styles.mono}>{getValue()}</span>,
    }),
    columnHelper.accessor("type", {
        header: "Type",
        size: 136,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ getValue }) => (
            <Chip size="small" color={getValue() === "automatic" ? "info" : "secondary"}>
                {typeLabels[getValue()]}
            </Chip>
        ),
    }),
    columnHelper.accessor("comment", { header: "Comment", minSize: 160, enableGlobalFilter: false }),
    columnHelper.accessor("created", {
        header: "Created",
        size: 136,
        enableGlobalFilter: false,
        sortDescFirst: true,
        sortFn: (rowA, rowB) => createdTime(rowA.original) - createdTime(rowB.original),
    }),
    columnHelper.display({ ...actionsColumn(), cell: ({ row }) => <RedirectActionsCell row={row} /> }),
]);
// Without the right to change redirects, there is nothing to select them for and no action
const readOnlyColumns = columns.slice(1, -1);

/** The redirects of the scope, with the ones the page tree creates when pages move. */
export function CmsRedirects() {
    const { redirects, setRedirects } = useCmsSite();
    const { can, site } = useCmsAccess();
    const canEdit = can("Redirect.update");
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [sorting, setSorting] = useState<SortingState>([]);
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

    const table = useTable({
        columns: canEdit ? columns : readOnlyColumns,
        data: redirects,
        getRowId: (redirect) => redirect.id,
        state: { globalFilter, columnFilters, rowSelection, sorting, pagination },
        globalFilterFn: includesTrimmedString,
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
    });
    const typeColumn = table.getColumn("type");

    function resetFilters() {
        table.setGlobalFilter("");
        table.resetColumnFilters(true);
    }

    function deleteSelected() {
        setRedirects((current) => current.filter((redirect) => rowSelection[redirect.id] !== true));
        setRowSelection({});
    }

    return (
        <PageTypeShell currentId="redirects">
            <ListLayout
                header={
                    <PageHeader
                        eyebrow="Project"
                        title="Redirects"
                        subtitle={`${redirects.length} redirects in ${formatSite(site)}`}
                        primaryAction={canEdit ? { label: "New redirect", icon: <Icon name="plus" /> } : undefined}
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={globalFilter}
                        onSearchChange={(value) => table.setGlobalFilter(value)}
                        labels={{ search: "Filter redirects", searchPlaceholder: "Filter by path" }}
                        resultCount={table.getRowCount()}
                    >
                        {typeFilters.map((filter) => (
                            <FilterChip
                                key={filter.label}
                                selected={typeColumn?.getFilterValue() === filter.value}
                                onClick={() => typeColumn?.setFilterValue(filter.value)}
                                count={
                                    filter.value == null
                                        ? typeColumn?.getFacetedRowModel().rows.length
                                        : (typeColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                                }
                            >
                                {filter.label}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                <Panel>
                    <Table
                        aria-label="Redirects"
                        table={table}
                        hideSkipLink
                        emptyState={
                            redirects.length === 0 ? (
                                <EmptyState
                                    icon={<Icon name="file" />}
                                    title="No redirects yet"
                                    description="Redirects are created automatically when a path changes."
                                />
                            ) : (
                                <EmptyState
                                    icon={<Icon name="search" />}
                                    title="No matching redirects"
                                    actions={
                                        <Button variant="outlined" color="secondary" size="small" onClick={resetFilters}>
                                            Clear filter
                                        </Button>
                                    }
                                />
                            )
                        }
                    />
                </Panel>
                {canEdit && (
                    <BulkActionBar
                        count={Object.keys(rowSelection).length}
                        onClear={() => setRowSelection({})}
                        actions={[{ label: "Delete", icon: <Icon name="trash" />, onClick: deleteSelected }]}
                    />
                )}
            </ListLayout>
        </PageTypeShell>
    );
}
