"use client";

import {
    columnFacetingFeature,
    columnFilteringFeature,
    type ColumnFiltersState,
    columnSizingFeature,
    columnVisibilityFeature,
    createFacetedRowModel,
    createFacetedUniqueValues,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFns,
    functionalUpdate,
    globalFilteringFeature,
    makeStateUpdater,
    metaHelper,
    type OnChangeFn,
    type ReactTable,
    type RowData,
    rowPaginationFeature,
    rowSelectionFeature,
    rowSortingFeature,
    sortFns,
    stateSlicesEqual,
    type TableFeature,
    tableFeatures,
    type TableOptions,
    useTable as useTanStackTable,
} from "@tanstack/react-table";

import type { TableColumnMeta } from "./Table";

const columnSizingFeatureWithoutDefaults: TableFeature = { ...columnSizingFeature, getDefaultColumnDef: () => ({}) };

const rowPaginationFeatureWithoutPageSize: TableFeature = {
    ...rowPaginationFeature,
    getInitialState: (initialState) => ({
        ...initialState,
        pagination: { pageIndex: 0, pageSize: Infinity, ...initialState.pagination },
    }),
};

/**
 * The TanStack features of `useTable`:
 *
 * - `size`, `minSize`, and the `meta` of `TableColumnMeta` in the column definitions
 * - hiding columns, e.g. with `TableColumnsButton`
 * - the selection of rows, e.g. with `selectionColumn`
 * - sorting
 * - paging
 * - a search in all columns, and filters per column
 * - the number of rows per value of a column, e.g. for the count of a `FilterChip`
 *
 * To use more features, add them to these and call TanStack's `useTable`:
 *
 * ```tsx
 * const features = tableFeatures({ ...defaultTableFeatures, columnOrderingFeature });
 * ```
 *
 * Don't add TanStack's own `columnSizingFeature`: it gives every column a `size`, so no column shares the remaining space. Don't add
 * its own `rowPaginationFeature` either: it pages every table by 10 rows.
 */
export const defaultTableFeatures = tableFeatures({
    columnSizingFeature: columnSizingFeatureWithoutDefaults,
    columnMeta: metaHelper<TableColumnMeta>(),
    columnVisibilityFeature,
    rowSelectionFeature,
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns,
    rowPaginationFeature: rowPaginationFeatureWithoutPageSize,
    paginatedRowModel: createPaginatedRowModel(),
    columnFilteringFeature,
    globalFilteringFeature,
    filteredRowModel: createFilteredRowModel(),
    filterFns,
    columnFacetingFeature,
    facetedRowModel: createFacetedRowModel(),
    facetedUniqueValues: createFacetedUniqueValues(),
});

/**
 * The type of `defaultTableFeatures`, e.g. for `createColumnHelper<DefaultTableFeatures, JobAd>()`.
 */
export type DefaultTableFeatures = typeof defaultTableFeatures;

/**
 * Creates a TanStack table for `Table` with `defaultTableFeatures`. Takes the options of TanStack's `useTable` without `features`.
 *
 * A change of the search or a filter through the table, e.g. `table.setGlobalFilter` or `column.setFilterValue`, goes back to the first
 * page and clears the selection.
 */
export function useTable<TData extends RowData>(
    options: Omit<TableOptions<DefaultTableFeatures, TData>, "features">,
): ReactTable<DefaultTableFeatures, TData> {
    const { onGlobalFilterChange, onColumnFiltersChange } = options;

    function resetOnChange<TValue>(onChange: OnChangeFn<TValue>, getValue: () => TValue): OnChangeFn<TValue> {
        return (updater) => {
            const previous = getValue();
            onChange(updater);
            if (!stateSlicesEqual(previous, functionalUpdate(updater, previous))) {
                table.setPageIndex(0);
                table.resetRowSelection(true);
            }
        };
    }

    const table: ReactTable<DefaultTableFeatures, TData> = useTanStackTable<DefaultTableFeatures, TData>({
        ...options,
        onGlobalFilterChange: resetOnChange(onGlobalFilterChange ?? ((updater) => makeStateUpdater("globalFilter", table)(updater)), (): unknown =>
            table.atoms.globalFilter.get(),
        ),
        onColumnFiltersChange: resetOnChange(
            onColumnFiltersChange ?? ((updater) => makeStateUpdater("columnFilters", table)(updater)),
            (): ColumnFiltersState => table.atoms.columnFilters.get(),
        ),
        features: defaultTableFeatures,
    });
    return table;
}
