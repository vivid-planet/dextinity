import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./TableHeader.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableHeaderOwnerState = Record<string, never>;

export interface TableHeaderSlots<Row extends ElementType = "tr"> {
    /**
     * Element for the `row` slot.
     *
     * @defaultValue `tr`
     */
    row?: Row;
}

export interface TableHeaderSlotProps<Row extends ElementType = "tr"> {
    /** Props for the `row` slot, the row of the header cells. */
    row?: SlotPropsValue<TableHeaderOwnerState, Row>;
}

export interface TableHeaderProps<Row extends ElementType = "tr"> extends Omit<HTMLAttributes<HTMLTableSectionElement>, "className" | "children"> {
    /** The header cells, one for each column. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TableHeaderSlots<Row>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableHeaderSlotProps<Row>;
}

/**
 * The row of column titles above the rows of a table.
 */
export const TableHeader: <Row extends ElementType = "tr">(props: TableHeaderProps<Row> & RefAttributes<HTMLTableSectionElement>) => ReactNode =
    forwardRef(function TableHeader<Row extends ElementType = "tr">(
        { children, className, slots, slotProps, ...restProps }: TableHeaderProps<Row>,
        ref: ForwardedRef<HTMLTableSectionElement>,
    ) {
        const ownerState: TableHeaderOwnerState = {};
        const RowSlot: ElementType = slots?.row ?? "tr";
        const rowProps = resolveSlotProps<TableHeaderOwnerState, Row, "tr">({
            ownProps: { className: styles.row },
            slotProps: slotProps?.row,
            ownerState,
        });

        return (
            <thead {...restProps} ref={ref} className={clsx(styles.root, className)}>
                <RowSlot {...rowProps}>{children}</RowSlot>
            </thead>
        );
    });
