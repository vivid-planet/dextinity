import {
    columnSizingFeature,
    metaHelper,
    type ReactTable,
    type RowData,
    rowSelectionFeature,
    type TableFeature,
    tableFeatures,
    type TableOptions,
    useTable as useTanStackTable,
} from "@tanstack/react-table";

import type { TableColumnMeta } from "./Table";

const columnSizingFeatureWithoutDefaults: TableFeature = { ...columnSizingFeature, getDefaultColumnDef: () => ({}) };

/**
 * The TanStack features of `useTable`: `size`, `minSize`, and the `meta` of `TableColumnMeta` in the column definitions, and
 * the selection of rows, e.g. with `selectionColumn`. To use more features, add them to these and call TanStack's `useTable`:
 *
 * ```tsx
 * const features = tableFeatures({ ...defaultTableFeatures, rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns });
 * ```
 *
 * Don't add TanStack's own `columnSizingFeature`: it gives every column a `size`, so no column shares the remaining space.
 */
export const defaultTableFeatures = tableFeatures({
    columnSizingFeature: columnSizingFeatureWithoutDefaults,
    columnMeta: metaHelper<TableColumnMeta>(),
    rowSelectionFeature,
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
