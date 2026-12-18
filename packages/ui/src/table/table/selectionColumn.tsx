"use client";

import type { Row, Row_RowSelection, RowData, StockFeatures, Table_RowSelection, TableFeatures } from "@tanstack/react-table";
import { useRef } from "react";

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

type SelectableRow<TFeatures extends TableFeatures, TData extends RowData> = Row<TFeatures, TData> & Row_RowSelection;

type SelectableTable<TFeatures extends TableFeatures, TData extends RowData> = Table_RowSelection<TFeatures, TData> & {
    getRowModel: () => { rows: Array<Row_RowSelection & { id: string }> };
    options: { enableRowRangeSelection?: boolean };
};

const lastClickedRowIdByTable = new WeakMap<object, string>();

/** Returns the IDs of the rows from the last clicked row to `row`, or `undefined` if the toggle changes only `row`. */
function getRangeRowIds<TFeatures extends TableFeatures, TData extends RowData>(
    table: SelectableTable<TFeatures, TData>,
    row: SelectableRow<TFeatures, TData>,
): Set<string> | undefined {
    if (table.options.enableRowRangeSelection === false || table.getSelectedRowIds().length === 0 || !row.getCanMultiSelect()) {
        return undefined;
    }
    const shownRows = table.getRowModel().rows;
    const lastClickedIndex = shownRows.findIndex((shownRow) => shownRow.id === lastClickedRowIdByTable.get(table));
    if (lastClickedIndex === -1) {
        return undefined;
    }
    const rowIndex = shownRows.findIndex((shownRow) => shownRow.id === row.id);
    const rangeRows = shownRows.slice(Math.min(lastClickedIndex, rowIndex), Math.max(lastClickedIndex, rowIndex) + 1);
    return new Set(rangeRows.filter((rangeRow) => rangeRow.getCanSelect() && rangeRow.getCanMultiSelect()).map((rangeRow) => rangeRow.id));
}

function toggleRowSelection<TFeatures extends TableFeatures, TData extends RowData>(
    table: SelectableTable<TFeatures, TData>,
    row: SelectableRow<TFeatures, TData>,
    checked: boolean,
    selectRange: boolean,
) {
    const rangeRowIds = selectRange ? getRangeRowIds(table, row) : undefined;
    lastClickedRowIdByTable.set(table, row.id);
    if (rangeRowIds === undefined) {
        row.toggleSelected(checked);
        return;
    }
    table.setRowSelection((old) => {
        const rowSelection = Object.fromEntries(Object.entries(old).filter(([id]) => !rangeRowIds.has(id)));
        if (checked) {
            for (const id of rangeRowIds) {
                rowSelection[id] = true;
            }
        }
        return rowSelection;
    });
}

function SelectionCell<TFeatures extends TableFeatures, TData extends RowData>({
    table,
    row,
    label,
}: {
    table: SelectableTable<TFeatures, TData>;
    row: SelectableRow<TFeatures, TData>;
    label: string;
}) {
    const selectRangeRef = useRef(false);
    return (
        <Checkbox
            className={styles.selectionCheckbox}
            aria-label={label}
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onKeyDown={(event) => {
                if (event.key === " ") {
                    selectRangeRef.current = event.shiftKey;
                }
            }}
            onClickCapture={(event) => {
                // Space clicks on keyup, with `detail` 0. Shift is often released before Space, so the Shift state of the keydown counts.
                if (event.detail > 0) {
                    selectRangeRef.current = event.shiftKey;
                }
            }}
            onChange={(checked) => {
                toggleRowSelection(table, row, checked, selectRangeRef.current);
                selectRangeRef.current = false;
            }}
            slotProps={{
                control: {
                    onMouseDown: (event) => {
                        if (event.shiftKey) {
                            // Stops text selection, but also the focus move. `focus()` alone would show the focus ring while Shift is held.
                            event.preventDefault();
                            event.currentTarget.focus({ focusVisible: false });
                        }
                    },
                },
            }}
        />
    );
}

/**
 * Returns the column definition of a checkbox column. Each row gets a checkbox that selects the row. Shift+click or Shift+Space selects
 * or clears the rows from the last clicked row, unless the table has `enableRowRangeSelection: false`. The header row gets a checkbox
 * that selects or clears all rows of the page. The table needs TanStack's `rowSelectionFeature`, which `useTable` has, and the page
 * holds the selection in `state.rowSelection` with `onRowSelectionChange`. Create the columns outside the component, or with `useMemo`
 * when they depend on props: new columns on each render mount the checkboxes again, and the focused checkbox loses its focus.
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
        header: ({ table }: { table: SelectableTable<TFeatures, TData> }) => {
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
        cell: ({ table, row }: { table: SelectableTable<TFeatures, TData>; row: SelectableRow<TFeatures, TData> }) => (
            <SelectionCell table={table} row={row} label={getLabel(row)} />
        ),
        meta,
    };
}
