import { clsx } from "clsx";
import { forwardRef, type ReactNode, type ThHTMLAttributes } from "react";

import styles from "./TableHeaderCell.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableHeaderCellOwnerState = {
    align: "start" | "center" | "end";
};

export interface TableHeaderCellProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align" | "className" | "children"> {
    /**
     * Horizontal alignment of the content, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
    /** The column's title. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * The title of a column, in the header row.
 */
export const TableHeaderCell = forwardRef<HTMLTableCellElement, TableHeaderCellProps>(function TableHeaderCell(
    { align = "start", children, className, ...restProps },
    ref,
) {
    const ownerState: TableHeaderCellOwnerState = { align };

    return (
        <th scope="col" {...restProps} ref={ref} data-align={ownerState.align} className={clsx(styles.root, className)}>
            {children}
        </th>
    );
});
