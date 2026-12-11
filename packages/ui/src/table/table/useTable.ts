import {
    columnSizingFeature,
    createPaginatedRowModel,
    createSortedRowModel,
    metaHelper,
    type ReactTable,
    type RowData,
    rowPaginationFeature,
    rowSelectionFeature,
    rowSortingFeature,
    sortFns,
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
 * The TanStack features of `useTable`: `size`, `minSize`, and the `meta` of `TableColumnMeta` in the column definitions, the
 * selection of rows, e.g. with `selectionColumn`, sorting, and paging. To use more features, add them to these and call
 * TanStack's `useTable`:
 *
 * ```tsx
 * const features = tableFeatures({ ...defaultTableFeatures, columnVisibilityFeature });
 * ```
 *
 * Don't add TanStack's own `columnSizingFeature`: it gives every column a `size`, so no column shares the remaining space. Don't add
 * its own `rowPaginationFeature` either: it pages every table by 10 rows.
 */
export const defaultTableFeatures = tableFeatures({
    columnSizingFeature: columnSizingFeatureWithoutDefaults,
    columnMeta: metaHelper<TableColumnMeta>(),
    rowSelectionFeature,
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns,
    rowPaginationFeature: rowPaginationFeatureWithoutPageSize,
    paginatedRowModel: createPaginatedRowModel(),
});

/**
 * The type of `defaultTableFeatures`, e.g. for `createColumnHelper<DefaultTableFeatures, JobAd>()`.
 */
export type DefaultTableFeatures = typeof defaultTableFeatures;

/**
 * Creates a TanStack table for `Table` with `defaultTableFeatures`. Takes the options of TanStack's `useTable` without `features`.
 */
export function useTable<TData extends RowData>(
    options: Omit<TableOptions<DefaultTableFeatures, TData>, "features">,
): ReactTable<DefaultTableFeatures, TData> {
    return useTanStackTable<DefaultTableFeatures, TData>({ ...options, features: defaultTableFeatures });
}
