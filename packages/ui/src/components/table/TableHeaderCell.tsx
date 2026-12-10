import { clsx } from "clsx";
import { forwardRef, type ReactNode, type ThHTMLAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./TableHeaderCell.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableHeaderCellOwnerState = {
    align: "start" | "center" | "end";
    /** The column can be sorted: the title is a button. */
    sortable: boolean;
    /** The order the column's rows are sorted in. */
    sort: "ascending" | "descending" | "none";
};

export interface TableHeaderCellSlotProps {
    /** Props for the `sortButton` slot, the button that holds the title of a sortable column. */
    sortButton?: SlotPropsValue<TableHeaderCellOwnerState, "button">;
    /** Props for the `sortIcon` slot, e.g. another icon `name`. */
    sortIcon?: SlotPropsValue<TableHeaderCellOwnerState, typeof Icon>;
}

export interface TableHeaderCellProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align" | "className" | "children"> {
    /**
     * Horizontal alignment of the content, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
    /**
     * The order the column's rows are sorted in, shown as an arrow next to the title. Only used with `onSort`.
     *
     * @defaultValue `"none"`
     */
    sort?: "ascending" | "descending" | "none";
    /** Called when the title is clicked, to change the order. Makes the column sortable. */
    onSort?: () => void;
    /** The column's title. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableHeaderCellSlotProps;
}

/**
 * The title of a column, in the header row.
 */
export const TableHeaderCell = forwardRef<HTMLTableCellElement, TableHeaderCellProps>(function TableHeaderCell(
    { align = "start", sort = "none", onSort, children, className, slotProps, ...restProps },
    ref,
) {
    const ownerState: TableHeaderCellOwnerState = { align, sortable: onSort != null, sort: onSort != null ? sort : "none" };

    const sortButtonProps = resolveSlotProps<TableHeaderCellOwnerState, "button", "button">({
        ownProps: { type: "button", className: styles.sortButton, onClick: () => onSort?.() },
        slotProps: slotProps?.sortButton,
        ownerState,
    });
    const sortIconProps = resolveSlotProps<TableHeaderCellOwnerState, typeof Icon, typeof Icon>({
        ownProps: { name: ownerState.sort === "descending" ? "arrow-down" : "arrow-up", className: styles.sortIcon },
        slotProps: slotProps?.sortIcon,
        ownerState,
    });

    return (
        <th
            scope="col"
            aria-sort={ownerState.sortable && ownerState.sort !== "none" ? ownerState.sort : undefined}
            {...restProps}
            ref={ref}
            data-align={ownerState.align}
            data-sortable={ownerState.sortable ? "" : undefined}
            data-sort={ownerState.sort}
            className={clsx(styles.root, className)}
        >
            {ownerState.sortable ? (
                <button {...sortButtonProps}>
                    {children}
                    <Icon {...sortIconProps} />
                </button>
            ) : (
                children
            )}
        </th>
    );
});
