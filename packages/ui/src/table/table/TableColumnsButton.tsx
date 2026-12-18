"use client";

import type { Column_ColumnVisibility, Column_RowSorting, RowData, TableFeatures } from "@tanstack/react-table";
import { clsx } from "clsx";
import { type ButtonHTMLAttributes, forwardRef } from "react";

import { Button } from "../../components/button/Button";
import { Icon } from "../../components/icon/Icon";
import { Menu, type MenuProps } from "../../components/menu/Menu";
import { MenuCheckboxItem, type MenuCheckboxItemProps } from "../../components/menu/MenuCheckboxItem";
import { columnNameOf } from "./columnNameOf";
import styles from "./TableColumnsButton.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableColumnsButtonOwnerState = {
    open: boolean;
};

export interface TableColumnsButtonLabels {
    /** The text of the button. */
    columns: string;
}

const defaultLabels: TableColumnsButtonLabels = {
    columns: "Columns",
};

export interface TableColumnsButtonSlotProps {
    /** Props for the menu, e.g. its `placement`. */
    menu?: Partial<Omit<MenuProps, "trigger" | "children" | "open" | "onOpenChange">>;
    /** Props for each item of the menu, e.g. its `className`. */
    item?: Partial<Omit<MenuCheckboxItemProps, "label" | "checked" | "onChange" | "disabled">>;
}

interface HideableColumn extends Pick<Column_ColumnVisibility, "getCanHide" | "getIsVisible" | "toggleVisibility"> {
    id: string;
    columnDef: { header?: unknown; meta?: unknown };
}

interface ColumnVisibilityTable {
    getAllLeafColumns(): HideableColumn[];
    getVisibleLeafColumns(): Array<{ id: string; accessorFn?: unknown }>;
    setPageIndex?(pageIndex: number): void;
}

function isSortedColumn(column: object): column is Pick<Column_RowSorting<TableFeatures, RowData>, "clearSorting"> {
    return (
        "getIsSorted" in column &&
        typeof column.getIsSorted === "function" &&
        column.getIsSorted() !== false &&
        "clearSorting" in column &&
        typeof column.clearSorting === "function"
    );
}

export interface TableColumnsButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "color" | "type"> {
    /** The TanStack table whose columns the menu shows and hides, with TanStack's `columnVisibilityFeature`. */
    table: ColumnVisibilityTable;
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the button, an item, Escape, or a click outside requests to open or close the menu. */
    onOpenChange: (open: boolean) => void;
    /** The built-in texts. */
    labels?: Partial<TableColumnsButtonLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableColumnsButtonSlotProps;
}

/**
 * A button with a menu that shows and hides the columns of a `Table`, e.g. in the `actions` of its `FilterBar`. The menu leaves out the
 * columns with `enableHiding: false`, such as the columns of `selectionColumn` and `actionsColumn`. The last visible column with an
 * accessor can't be hidden. Hiding a column also removes it from the sort, so that the order of the rows never depends on a column the
 * user can't see, and then goes back to the first page, as sorting through a column title does. The page keeps the hidden columns in
 * `state.columnVisibility`:
 *
 * ```tsx
 * const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({});
 * const table = useTable({ columns, data: jobAds, state: { columnVisibility }, onColumnVisibilityChange: setColumnVisibility });
 * const [open, setOpen] = useState(false);
 *
 * <FilterBar … actions={<TableColumnsButton table={table} open={open} onOpenChange={setOpen} />} />
 * ```
 *
 * @import import { TableColumnsButton } from "@dextinity/ui/table";
 */
export const TableColumnsButton = forwardRef<HTMLButtonElement, TableColumnsButtonProps>(function TableColumnsButton(
    { table, open, onOpenChange, labels: labelsProp, className, slotProps, ...restProps },
    ref,
) {
    const ownerState: TableColumnsButtonOwnerState = { open };
    const labels = { ...defaultLabels, ...labelsProp };
    const visibleDataColumns = table.getVisibleLeafColumns().filter((column) => column.accessorFn != null);
    const lastVisibleDataColumnId = visibleDataColumns.length === 1 ? visibleDataColumns[0].id : undefined;

    return (
        <Menu
            placement="bottom-end"
            {...slotProps?.menu}
            open={open}
            onOpenChange={onOpenChange}
            trigger={
                <Button
                    {...restProps}
                    ref={ref}
                    variant="outlined"
                    color="secondary"
                    size="small"
                    startIcon={<Icon name="columns-3" />}
                    data-open={ownerState.open ? "" : undefined}
                    className={clsx(styles.root, className)}
                >
                    {labels.columns}
                </Button>
            }
        >
            {table
                .getAllLeafColumns()
                .filter((column) => column.getCanHide())
                .map((column) => {
                    const visible = column.getIsVisible();
                    return (
                        <MenuCheckboxItem
                            {...slotProps?.item}
                            key={column.id}
                            label={columnNameOf(column)}
                            checked={visible}
                            disabled={column.id === lastVisibleDataColumnId}
                            onChange={(checked) => {
                                column.toggleVisibility(checked);
                                if (!checked && isSortedColumn(column)) {
                                    column.clearSorting();
                                    table.setPageIndex?.(0);
                                }
                            }}
                        />
                    );
                })}
        </Menu>
    );
});
