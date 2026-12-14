import type { Row, Row_RowSelection, RowData, StockFeatures, Table_RowSelection, TableFeatures } from "@tanstack/react-table";

import { Checkbox } from "../../components/checkbox/Checkbox";
import type { TableColumnMeta } from "./Table";
import styles from "./Table.module.scss";

export interface SelectionColumnLabels {
    /** Name of the checkbox in the header row, which selects all rows of the current page. */
    selectAll: string;
}

const defaultLabels: SelectionColumnLabels = {
    selectAll: "Select all rows on this page",
};

export interface SelectionColumnOptions<TFeatures extends TableFeatures, TData extends RowData> {
    /** Returns the name of a row's checkbox, e.g. `Select ${row.original.title}`. */
    getLabel: (row: Row<TFeatures, TData>) => string;
    /** The built-in texts. */
    labels?: Partial<SelectionColumnLabels>;
}

/**
 * Returns the column definition of a checkbox column. Each row gets a checkbox that selects the row. The header row gets a checkbox that
 * selects or clears all rows of the page. The table needs TanStack's `rowSelectionFeature`, which `useTable` has, and the page holds
 * the selection in `state.rowSelection` with `onRowSelectionChange`. Create the columns outside the component, or with `useMemo` when they
 * depend on props: new columns on each render mount the checkboxes again, and the focused checkbox loses its focus.
 *
 * ```tsx
 * const columns = columnHelper.columns([
 *     columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
 *     columnHelper.accessor("title", { header: "Title" }),
 * ]);
 *
 * function JobAdsTable({ jobAds }: { jobAds: JobAd[] }) {
 *     const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
 *     const table = useTable({
 *         columns,
 *         data: jobAds,
 *         getRowId: (jobAd) => jobAd.id,
 *         state: { rowSelection },
 *         onRowSelectionChange: setRowSelection,
 *     });
 *     return <Table table={table} aria-label="Job ads" />;
 * }
 * ```
 */
export function selectionColumn<TFeatures extends TableFeatures & Pick<StockFeatures, "rowSelectionFeature">, TData extends RowData>({
    getLabel,
    labels: labelsProp,
}: SelectionColumnOptions<TFeatures, TData>) {
    const labels = { ...defaultLabels, ...labelsProp };
    const meta: TableColumnMeta = { width: "var(--dextinity-table-root-selection-column-width)" };
    return {
        id: "selection",
        enableHiding: false,
        header: ({ table }: { table: Table_RowSelection<TFeatures, TData> & { getRowModel: () => { rows: Row_RowSelection[] } } }) => {
            const allSelected = table.getIsAllPageRowsSelected();
            return (
                <Checkbox
                    className={styles.selectionCheckbox}
                    aria-label={labels.selectAll}
                    checked={allSelected}
                    disabled={!table.getRowModel().rows.some((row) => row.getCanSelect())}
                    indeterminate={!allSelected && table.getIsSomePageRowsSelected()}
                    onChange={(checked) => table.toggleAllPageRowsSelected(checked)}
                />
            );
        },
        cell: ({ row }: { row: Row<TFeatures, TData> & Row_RowSelection }) => (
            <Checkbox
                className={styles.selectionCheckbox}
                aria-label={getLabel(row)}
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onChange={(checked) => row.toggleSelected(checked)}
            />
        ),
        meta,
    };
}
