import { FlexRender, type Row, type RowData, type Table as TanStackTable, type TableFeatures } from "@tanstack/react-table";
import { clsx } from "clsx";
import type { ComponentPropsWithRef, ReactNode } from "react";

import { Skeleton } from "../../components/skeleton/Skeleton";
import { TableBody } from "../../components/table/TableBody";
import { TableCell } from "../../components/table/TableCell";
import { TableHeader } from "../../components/table/TableHeader";
import { TableHeaderCell } from "../../components/table/TableHeaderCell";
import {
    type TableColumnWidth,
    TableRoot,
    type TableRootOwnerState,
    type TableRootProps,
    type TableRootSlotProps,
} from "../../components/table/TableRoot";
import { TableRow, type TableRowProps } from "../../components/table/TableRow";
import { hasRenderableContent } from "../../utils/hasRenderableContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./Table.module.scss";

/**
 * The `meta` of a column that `Table` reads. Register it with `columnMeta: metaHelper<TableColumnMeta>()` in the table's
 * features, or with a type that extends it; `defaultTableFeatures` does this.
 */
export interface TableColumnMeta {
    /**
     * Horizontal alignment of the column's title and cells, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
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
}

export interface TableProps<TFeatures extends TableFeatures, TData extends RowData> extends Omit<
    TableRootProps,
    "columnWidths" | "children" | "footer" | "slotProps"
> {
    /** The TanStack table whose rows to show, from `useTable` of this package or of TanStack. */
    table: TanStackTable<TFeatures, TData>;
    /**
     * Shown in the table's body while the table has no rows and `loading` isn't set, e.g. an `EmptyState`. The toolbar and the header
     * row stay.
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
 * For a ref, use `slotProps`, e.g. `slotProps={{ table: { ref } }}`.
 *
 * ```tsx
 * const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
 * const columns = columnHelper.columns([
 *     columnHelper.accessor("title", { header: "Title", minSize: 200 }),
 *     columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
 * ]);
 *
 * const table = useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });
 * return <Table table={table} aria-label="Job ads" emptyState={<EmptyState title="No job ads" />} />;
 * ```
 *
 * @import import { Table } from "@dextinity/ui/table";
 */
export function Table<TFeatures extends TableFeatures, TData extends RowData>({
    table,
    emptyState,
    loading,
    getRowProps,
    className,
    slotProps,
    ...restProps
}: TableProps<TFeatures, TData>) {
    const ownerState: TableOwnerState = { loading: loading === true };
    const columns = (table.getHeaderGroups().at(-1)?.headers ?? []).map((header) => {
        const meta = columnMetaOf(header.column.columnDef);
        return { header, meta, width: columnWidthOf(header.column.columnDef, meta) };
    });
    const rows = table.getRowModel().rows;
    const { emptyState: emptyStateSlotProps, placeholderRow: placeholderRowSlotProps, ...tableRootSlotProps } = slotProps ?? {};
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
        if (rows.length === 0 && hasRenderableContent(emptyState)) {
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
                <TableRow {...rowProps} key={row.id} selected={rowProps?.selected === true || isRowSelected(row)}>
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

    return (
        <TableRoot
            {...restProps}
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
            <TableHeader>
                {columns.map(({ header, meta }) => (
                    <TableHeaderCell key={header.id} align={meta.align}>
                        {header.isPlaceholder ? null : <FlexRender header={header} />}
                    </TableHeaderCell>
                ))}
            </TableHeader>
            <TableBody>{renderBody()}</TableBody>
        </TableRoot>
    );
}
