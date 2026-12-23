import {
    type Column_RowSorting,
    FlexRender,
    type PaginationState,
    type Row,
    type RowData,
    type Table as TanStackTable,
    type Table_RowPagination,
    type TableFeatures,
} from "@tanstack/react-table";
import { clsx } from "clsx";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { Pagination, type PaginationLabels } from "../../components/pagination/Pagination";
import { Skeleton } from "../../components/skeleton/Skeleton";
import { TableBody } from "../../components/table/TableBody";
import { TableCell } from "../../components/table/TableCell";
import { TableHeader } from "../../components/table/TableHeader";
import { TableHeaderCell, type TableHeaderCellLabels } from "../../components/table/TableHeaderCell";
import {
    type TableColumnWidth,
    TableRoot,
    type TableRootLabels,
    type TableRootOwnerState,
    type TableRootProps,
    type TableRootSlotProps,
} from "../../components/table/TableRoot";
import { TableRow, type TableRowProps } from "../../components/table/TableRow";
import { hasRenderableContent } from "../../utils/hasRenderableContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { columnNameOf } from "./columnNameOf";
import { RowReorderContext, type TableRowMove, useRowReorder } from "./rowReorder";
import styles from "./Table.module.scss";

export type { TableRowMove } from "./rowReorder";

/**
 * The `meta` of a column that `Table` and `TableColumnsButton` read. Register it with
 * `columnMeta: metaHelper<TableColumnMeta>()` in the table's features, or with a type that extends it; `defaultTableFeatures` does this.
 */
export interface TableColumnMeta {
    /**
     * Horizontal alignment of the column's title and cells, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
    /** The column's name in the menu of `TableColumnsButton` and in the sort tooltips of the column titles, e.g. when its `header` isn't a string. */
    label?: string;
    /** The column's `cell` returns the whole cell, e.g. a `TableActionsCell`, instead of the content of a `TableCell`. */
    rendersOwnCell?: boolean;
    /** The column's width as a CSS length, e.g. a token, for a width that `size` in pixels can't give. Takes the place of `size`. */
    width?: string;
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableOwnerState = {
    loading: boolean;
};

export interface TableSlotProps extends TableRootSlotProps {
    /** Props for the `emptyState` slot, the cell across all columns that holds `emptyState`. */
    emptyState?: SlotPropsValue<TableOwnerState, "td">;
    /** Props for each `placeholderRow` slot, the rows shown while the table loads its first rows. */
    placeholderRow?: SlotPropsValue<TableOwnerState, "tr">;
    /**
     * Props for the `pagination` slot, the `Pagination` below the table while it pages its rows, e.g. `pageSizeOptions`. Its texts are
     * in `labels`.
     */
    pagination?: TablePaginationProps | ((ownerState: TableOwnerState) => TablePaginationProps);
}

type TablePaginationProps = Omit<
    ComponentPropsWithRef<typeof Pagination>,
    "page" | "pageSize" | "total" | "hasNextPage" | "pageEntryCount" | "onPageChange" | "onPageSizeChange" | "labels"
>;

export interface TableLabels extends TableRootLabels, PaginationLabels, TableHeaderCellLabels {
    /** The tooltip on the title of an unsorted column while other columns are sorted, from their names in sort order and the column's name. */
    addToSortTooltip: (sortedColumnNames: string[], columnName: string) => string;
}

const defaultLabels: Pick<TableLabels, "addToSortTooltip"> = {
    addToSortTooltip: (sortedColumnNames, columnName) => `Shift+click to sort by ${sortedColumnNames.join(", ")}, then ${columnName}`,
};

export interface TableProps<TFeatures extends TableFeatures, TData extends RowData> extends Omit<
    TableRootProps,
    "columnWidths" | "children" | "footer" | "labels" | "slotProps"
> {
    /** The TanStack table whose rows to show, from `useTable` of this package or of TanStack. */
    table: TanStackTable<TFeatures, TData>;
    /**
     * Shown in place of the rows, the header row, and the page controls while the table has no rows and `loading` isn't set, e.g. an
     * `EmptyState`. The toolbar stays.
     */
    emptyState?: ReactNode;
    /**
     * Shows placeholder rows until the table has rows, with a bar in each column that has an accessor. To keep the rows during a reload,
     * e.g. of another page, keep passing the current rows in `data`, e.g. Apollo's `previousData`. Table then dims them. The toolbar and
     * the header row stay.
     */
    loading?: boolean;
    /**
     * Returns the props of a row, e.g. `selected` for the row whose item is open. A row is also shown as selected while the table's
     * `rowSelection` contains it, e.g. after its checkbox of `selectionColumn` was checked.
     */
    getRowProps?: (row: Row<TFeatures, TData>) => Omit<TableRowProps, "children"> & { [dataAttribute: `data-${string}`]: string | undefined };
    /**
     * Called when a row is moved with its handle of `reorderColumn`, by dragging or with the keyboard. Move the item in `data` from
     * `fromIndex` to `toIndex`. Moving is off while the table is sorted by a column.
     *
     * Needs `getRowId` of the table to return a stable id of the item, e.g. `(item) => item.id`. With the default ids from the rows'
     * positions, the focus stays at the old position after a move with the keyboard, so the next move would move another row.
     */
    onRowMove?: (move: TableRowMove) => void;
    /** The built-in texts of the table and of its page controls. */
    labels?: Partial<TableLabels>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableSlotProps;
}

const placeholderRowWidths = ["72%", "56%", "64%", "48%", "60%"];

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isAlign(value: unknown): value is TableColumnMeta["align"] {
    return value === "start" || value === "center" || value === "end";
}

function isRowSelected(row: object) {
    return "getIsSelected" in row && typeof row.getIsSelected === "function" && row.getIsSelected() === true;
}

type SortableColumn = Pick<Column_RowSorting<TableFeatures, RowData>, "getCanMultiSort" | "getIsSorted" | "getSortIndex" | "toggleSorting">;

function isSortableColumn(column: object): column is SortableColumn {
    return "getCanSort" in column && typeof column.getCanSort === "function" && column.getCanSort() === true;
}

function sortOrderOf(column: SortableColumn) {
    const direction = column.getIsSorted();
    if (direction === "asc") {
        return "ascending";
    }
    return direction === "desc" ? "descending" : "none";
}

type PagingTable = Pick<Table_RowPagination<TableFeatures, RowData>, "getCanNextPage" | "getRowCount" | "setPageIndex" | "setPagination">;

function isPagingTable(table: object): table is PagingTable {
    return "getRowCount" in table && typeof table.getRowCount === "function" && "setPagination" in table;
}

function sortedColumnIdsOf(table: object): string[] {
    const atom = "atoms" in table && isRecord(table.atoms) ? table.atoms.sorting : undefined;
    const sorting: unknown = isRecord(atom) && typeof atom.get === "function" ? atom.get() : undefined;
    return Array.isArray(sorting) ? sorting.flatMap((sort: unknown) => (isRecord(sort) && typeof sort.id === "string" ? [sort.id] : [])) : [];
}

function paginationOf(table: object): PaginationState | undefined {
    const atom = "atoms" in table && isRecord(table.atoms) ? table.atoms.pagination : undefined;
    const pagination: unknown = isRecord(atom) && typeof atom.get === "function" ? atom.get() : undefined;
    if (!isRecord(pagination) || typeof pagination.pageIndex !== "number" || typeof pagination.pageSize !== "number") {
        return undefined;
    }
    return { pageIndex: pagination.pageIndex, pageSize: pagination.pageSize };
}

function hasUnknownRowCount(table: object) {
    const options = "options" in table && isRecord(table.options) ? table.options : {};
    return options.manualPagination === true && options.rowCount == null;
}

function columnMetaOf(columnDef: object): TableColumnMeta {
    const meta = "meta" in columnDef && isRecord(columnDef.meta) ? columnDef.meta : {};
    return {
        align: isAlign(meta.align) ? meta.align : undefined,
        rendersOwnCell: meta.rendersOwnCell === true,
        width: typeof meta.width === "string" ? meta.width : undefined,
    };
}

function columnWidthOf(columnDef: object, meta: TableColumnMeta): TableColumnWidth {
    if (meta.width != null) {
        return { width: meta.width };
    }
    if ("size" in columnDef && typeof columnDef.size === "number") {
        return { width: columnDef.size };
    }
    return { minWidth: "minSize" in columnDef && typeof columnDef.minSize === "number" ? columnDef.minSize : undefined };
}

/**
 * Shows the rows of a TanStack table below a header row with the column titles.
 *
 * A column without `size` shares the remaining space with the other columns without `size`, down to its `minSize`.
 *
 * A click on the title of a column with an accessor sorts the rows by it and goes back to the first page; `enableSorting: false` turns
 * this off for a column. Shift+click sorts by the column after the columns that are sorted already; Ctrl and ⌘ work too. To start with
 * an order, or when a server sorts the rows, keep the order in `state.sorting` with `onSortingChange`. A server sorts by every entry of
 * `state.sorting`, in order; for a server that sorts by one column only, set `enableMultiSort: false`.
 *
 * To show the rows page by page, with page controls below the table, keep `state.pagination` with a page size, e.g.
 * `{ pageIndex: 0, pageSize: 25 }`, with `onPaginationChange`. Without a page size, the table shows all rows. When the table pages the
 * rows itself, keep the same `data` array between renders, e.g. with `useMemo`: TanStack goes back to the first page when `data` is a
 * new array.
 *
 * When a server sorts, filters, and pages the rows, set `manualSorting`, `manualFiltering`, `manualPagination`, and the number of all
 * rows in `rowCount`. For a server that doesn't count the rows, leave out `rowCount` and say whether there is a next page in
 * `pageCount`, e.g. `pageCount: hasNextPage ? -1 : pagination.pageIndex + 1`; TanStack takes `-1` as an unknown number of pages. The
 * page controls then show no total and no page buttons. Set `loading` while a page loads: until it arrives, the "next page" button is
 * off, so that a second click can't go to a page that may not exist, and the range is hidden.
 *
 * For a ref, use `slotProps`, e.g. `slotProps={{ table: { ref } }}`.
 *
 * ```tsx
 * const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
 * const columns = columnHelper.columns([
 *     columnHelper.accessor("title", { header: "Title", minSize: 200 }),
 *     columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
 * ]);
 *
 * function JobAdsTable({ jobAds }: { jobAds: JobAd[] }) {
 *     const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });
 *     return <Table table={table} aria-label="Job ads" emptyState={<EmptyState title="No job ads" />} />;
 * }
 * ```
 *
 * @import import { Table } from "@dextinity/ui/table";
 */
export function Table<TFeatures extends TableFeatures, TData extends RowData>({
    table,
    emptyState,
    loading,
    getRowProps,
    onRowMove,
    labels,
    className,
    slotProps,
    ...restProps
}: TableProps<TFeatures, TData>) {
    const ownerState: TableOwnerState = { loading: loading === true };
    const allLabels = { ...defaultLabels, ...labels };
    const columns = (table.getHeaderGroups().at(-1)?.headers ?? []).map((header) => {
        const meta = columnMetaOf(header.column.columnDef);
        return { header, meta, width: columnWidthOf(header.column.columnDef, meta) };
    });
    const rows = table.getRowModel().rows;
    const showsEmptyState = rows.length === 0 && !ownerState.loading && hasRenderableContent(emptyState);
    const rowReorder = useRowReorder({ sorted: sortedColumnIdsOf(table).length > 0, rows, onRowMove });
    const {
        emptyState: emptyStateSlotProps,
        placeholderRow: placeholderRowSlotProps,
        pagination: paginationSlotProps,
        ...tableRootSlotProps
    } = slotProps ?? {};
    const rootOwnProps: ComponentPropsWithRef<"div"> & { "data-loading"?: string } = { "data-loading": ownerState.loading ? "" : undefined };
    const emptyStateProps = resolveSlotProps<TableOwnerState, "td", "td">({
        ownProps: { colSpan: columns.length, className: styles.emptyState },
        slotProps: emptyStateSlotProps,
        ownerState,
    });
    const placeholderRowProps = resolveSlotProps<TableOwnerState, "tr", "tr">({
        ownProps: { "aria-hidden": true, className: styles.placeholderRow },
        slotProps: placeholderRowSlotProps,
        ownerState,
    });

    const pagingTable = isPagingTable(table) ? table : undefined;
    const sortedColumnIds = sortedColumnIdsOf(table);
    const sortedColumnCount = sortedColumnIds.length;
    const sortedColumnNames = sortedColumnIds.map((id) => {
        const sortedColumn = columns.find(({ header }) => header.column.id === id)?.header.column;
        return sortedColumn != null ? columnNameOf(sortedColumn) : id;
    });
    const pagination = pagingTable != null ? paginationOf(pagingTable) : undefined;
    const paginationProps = typeof paginationSlotProps === "function" ? paginationSlotProps(ownerState) : paginationSlotProps;

    function renderPagination() {
        if (pagingTable == null || pagination == null) {
            return null;
        }
        const showsAllRowsOnOnePage = !Number.isFinite(pagination.pageSize);
        const isLoadingWithoutRows = rows.length === 0 && ownerState.loading;
        const hasNoRowsOnAnyPage = showsEmptyState && pagingTable.getRowCount() === 0;
        if (showsAllRowsOnOnePage || isLoadingWithoutRows || hasNoRowsOnAnyPage) {
            return null;
        }
        return (
            <Pagination
                {...paginationProps}
                className={clsx(styles.pagination, paginationProps?.className)}
                page={pagination.pageIndex + 1}
                pageSize={pagination.pageSize}
                {...(hasUnknownRowCount(pagingTable)
                    ? {
                          hasNextPage: !ownerState.loading && pagingTable.getCanNextPage(),
                          pageEntryCount: ownerState.loading ? undefined : rows.length,
                      }
                    : { total: pagingTable.getRowCount() })}
                onPageChange={(page) => pagingTable.setPageIndex(page - 1)}
                onPageSizeChange={(pageSize) => pagingTable.setPagination({ pageIndex: 0, pageSize })}
                labels={labels}
            />
        );
    }

    function renderBody() {
        if (rows.length === 0 && ownerState.loading) {
            return placeholderRowWidths.map((width) => (
                <tr key={width} {...placeholderRowProps}>
                    {columns.map(({ header, meta }) => (
                        <TableCell key={header.id} align={meta.align}>
                            {header.column.accessorFn != null && <Skeleton width={width} />}
                        </TableCell>
                    ))}
                </tr>
            ));
        }
        if (showsEmptyState) {
            return (
                <tr>
                    <td {...emptyStateProps}>{emptyState}</td>
                </tr>
            );
        }
        return rows.map((row) => {
            const cells = row.getAllCellsByColumnId();
            const rowProps = getRowProps?.(row);
            return (
                <TableRow
                    {...rowProps}
                    {...rowReorder.getRowProps(row, rowProps)}
                    key={row.id}
                    selected={rowProps?.selected === true || isRowSelected(row)}
                >
                    {columns.map(({ header, meta }) => {
                        const cell = cells[header.column.id];
                        return meta.rendersOwnCell ? (
                            <FlexRender key={cell.id} cell={cell} />
                        ) : (
                            <TableCell key={cell.id} align={meta.align}>
                                <FlexRender cell={cell} />
                            </TableCell>
                        );
                    })}
                </TableRow>
            );
        });
    }

    const tableRoot = (
        <TableRoot
            {...restProps}
            labels={labels}
            footer={renderPagination()}
            hideSkipLink={showsEmptyState || restProps.hideSkipLink}
            columnWidths={columns.map((column) => column.width)}
            aria-busy={ownerState.loading ? true : restProps["aria-busy"]}
            className={clsx(styles.root, className)}
            slotProps={{
                ...tableRootSlotProps,
                root: (tableRootOwnerState: TableRootOwnerState) =>
                    resolveSlotProps<TableRootOwnerState, "div", "div">({
                        ownProps: rootOwnProps,
                        slotProps: tableRootSlotProps.root,
                        ownerState: tableRootOwnerState,
                    }),
            }}
        >
            {!showsEmptyState && (
                <TableHeader>
                    {columns.map(({ header, meta }) => {
                        const column = header.column;
                        const sortable = !header.isPlaceholder && isSortableColumn(column);
                        const sortOrder = sortable ? sortOrderOf(column) : undefined;
                        const showsAddToSortTooltip = sortable && sortOrder === "none" && sortedColumnCount > 0 && column.getCanMultiSort();
                        return (
                            <TableHeaderCell
                                key={header.id}
                                align={meta.align}
                                sort={sortOrder}
                                sortPosition={sortable && sortOrder !== "none" && sortedColumnCount > 1 ? column.getSortIndex() + 1 : undefined}
                                onSort={
                                    sortable
                                        ? ({ addToSort }) => {
                                              column.toggleSorting(undefined, addToSort);
                                              pagingTable?.setPageIndex(0);
                                          }
                                        : undefined
                                }
                                sortTooltip={
                                    showsAddToSortTooltip
                                        ? { content: allLabels.addToSortTooltip(sortedColumnNames, columnNameOf(column)) }
                                        : undefined
                                }
                                labels={labels}
                            >
                                {header.isPlaceholder ? null : <FlexRender header={header} />}
                            </TableHeaderCell>
                        );
                    })}
                </TableHeader>
            )}
            <TableBody>{renderBody()}</TableBody>
        </TableRoot>
    );

    return (
        <RowReorderContext.Provider value={rowReorder.contextValue}>
            {tableRoot}
            {rowReorder.liveRegion}
        </RowReorderContext.Provider>
    );
}
