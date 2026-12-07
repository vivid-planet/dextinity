import { clsx } from "clsx";
import { forwardRef, type ReactNode, type TdHTMLAttributes } from "react";

import styles from "./TableCell.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableCellOwnerState = {
    align: "start" | "center" | "end";
};

export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "align" | "className" | "children"> {
    /**
     * Horizontal alignment of the content, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
    /** The cell's content: text or any component. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * Shows one value of a row's item.
 */
export const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(function TableCell(
    { align = "start", children, className, ...restProps },
    ref,
) {
    const ownerState: TableCellOwnerState = { align };

    return (
        <td {...restProps} ref={ref} data-align={ownerState.align} className={clsx(styles.root, className)}>
            {children}
        </td>
    );
});
