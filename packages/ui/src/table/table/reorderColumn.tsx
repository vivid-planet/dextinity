import type { Row, RowData, TableFeatures } from "@tanstack/react-table";

import { RowReorderHandle } from "./RowReorderHandle";
import type { TableColumnMeta } from "./Table";
import styles from "./Table.module.scss";

export interface ReorderColumnLabels {
    /** The column's title, read only by screen readers. */
    title: string;
    /** Name and tooltip of a row's handle, from the name of the row's item. */
    move: (name: string) => string;
    /** Tooltip and description of the handles while the table is sorted by a column, which turns moving off. */
    sorted: string;
    /** Announced when a row is moved with the keyboard; positions count the shown rows. */
    moved: (name: string, position: number, count: number) => string;
}

const defaultLabels: ReorderColumnLabels = {
    title: "Order",
    move: (name) => `Move ${name}`,
    sorted: "To move rows, clear the sorting",
    moved: (name, position, count) => `${name}, position ${position} of ${count}`,
};

export interface ReorderColumnOptions<TFeatures extends TableFeatures, TData extends RowData> {
    /** Returns the name of a row's item, e.g. `row.original.title`, for the name of its handle and the announcements. */
    getRowName: (row: Row<TFeatures, TData>) => string;
    /** The built-in texts. */
    labels?: Partial<ReorderColumnLabels>;
}

/**
 * Returns the column definition of a column with a handle in each row, which moves the row by dragging it or with the arrow keys, Home,
 * and End on it. Screen readers announce the new position. The page keeps the order in `data` and moves the item in `onRowMove` of
 * `Table`; without it, the column stays empty. The table's `getRowId` has to return a stable id of the item, so the focus follows a row
 * moved with the keyboard:
 *
 * ```tsx
 * const columns = columnHelper.columns([
 *     columnHelper.display(reorderColumn({ getRowName: (row) => row.original.title })),
 *     columnHelper.accessor("title", { header: "Title" }),
 * ]);
 *
 * const [categories, setCategories] = useState(initialCategories);
 * const table = useTable({ columns, data: categories, getRowId: (category) => category.id });
 * return (
 *     <Table
 *         table={table}
 *         aria-label="Categories"
 *         onRowMove={({ fromIndex, toIndex }) => setCategories((previous) => moveItem(previous, fromIndex, toIndex))}
 *     />
 * );
 * ```
 *
 * While the table is sorted by a column, the handles are disabled and explain why: the rows then show in another order than `data`, so
 * a row would not land where it was dropped. To move rows, the user clears the sorting, so turn off sorting by the columns, e.g. with
 * `enableSorting: false`, where moving matters more.
 */
export function reorderColumn<TFeatures extends TableFeatures, TData extends RowData>({
    getRowName,
    labels: labelsProp,
}: ReorderColumnOptions<TFeatures, TData>) {
    const labels = { ...defaultLabels, ...labelsProp };
    const meta: TableColumnMeta = { width: "var(--dextinity-table-reorder-column-width)" };
    return {
        id: "reorder",
        enableHiding: false,
        enableSorting: false,
        header: () => <span className={styles.hiddenTitle}>{labels.title}</span>,
        cell: ({ row }: { row: Row<TFeatures, TData> }) => <RowReorderHandle rowId={row.id} name={getRowName(row)} labels={labels} />,
        meta,
    };
}
