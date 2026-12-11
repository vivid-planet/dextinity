import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type ReactNode, type RefAttributes, type ThHTMLAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./TableHeaderCell.module.scss";

type TableHeaderCellSortButtonElement = ElementType<{ type?: "button" }>;
type TableHeaderCellSortIconElement = ElementType<{ name: "arrow-up" | "arrow-down" }>;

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

export interface TableHeaderCellSlots<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
> {
    /**
     * Element for the `sortButton` slot.
     *
     * @defaultValue `button`
     */
    sortButton?: SortButton;
    /**
     * Element for the `sortIcon` slot.
     *
     * @defaultValue `Icon`
     */
    sortIcon?: SortIcon;
}

export interface TableHeaderCellSlotProps<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
> {
    /** Props for the `sortButton` slot, the button that holds the title of a sortable column. */
    sortButton?: SlotPropsValue<TableHeaderCellOwnerState, SortButton>;
    /** Props for the `sortIcon` slot, e.g. another icon `name`. */
    sortIcon?: SlotPropsValue<TableHeaderCellOwnerState, SortIcon>;
}

export interface TableHeaderCellProps<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
> extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align" | "className" | "children"> {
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
    /** Sets which element a named inner part renders as. */
    slots?: TableHeaderCellSlots<SortButton, SortIcon>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableHeaderCellSlotProps<SortButton, SortIcon>;
}

/**
 * The title of a column, in the header row.
 */
export const TableHeaderCell: <
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
>(
    props: TableHeaderCellProps<SortButton, SortIcon> & RefAttributes<HTMLTableCellElement>,
) => ReactNode = forwardRef(function TableHeaderCell<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
>(
    { align = "start", sort = "none", onSort, children, className, slots, slotProps, ...restProps }: TableHeaderCellProps<SortButton, SortIcon>,
    ref: ForwardedRef<HTMLTableCellElement>,
) {
    const ownerState: TableHeaderCellOwnerState = { align, sortable: onSort != null, sort: onSort != null ? sort : "none" };

    const SortButtonSlot: ElementType = slots?.sortButton ?? "button";
    const SortIconSlot: ElementType = slots?.sortIcon ?? Icon;

    const sortButtonProps = resolveSlotProps<TableHeaderCellOwnerState, SortButton, "button">({
        ownProps: { type: "button", className: styles.sortButton, onClick: () => onSort?.() },
        slotProps: slotProps?.sortButton,
        ownerState,
    });
    const sortIconProps = resolveSlotProps<TableHeaderCellOwnerState, SortIcon, typeof Icon>({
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
                <SortButtonSlot {...sortButtonProps}>
                    {children}
                    <SortIconSlot {...sortIconProps} />
                </SortButtonSlot>
            ) : (
                children
            )}
        </th>
    );
});
