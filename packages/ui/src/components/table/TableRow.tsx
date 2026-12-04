import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import styles from "./TableRow.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableRowOwnerState = {
    selected: boolean;
};

export interface TableRowProps extends Omit<HTMLAttributes<HTMLTableRowElement>, "className" | "children"> {
    /** The cells, one for each column. */
    children: ReactNode;
    /**
     * Shows the row as selected, e.g. while its checkbox is checked. Screen readers learn the selection from the checkbox, not from the
     * row.
     *
     * @defaultValue `false`
     */
    selected?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * A row of the table, which shows one item.
 */
export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(function TableRow({ children, selected, className, ...restProps }, ref) {
    const ownerState: TableRowOwnerState = { selected: selected === true };

    return (
        <tr {...restProps} ref={ref} data-selected={ownerState.selected ? "" : undefined} className={clsx(styles.root, className)}>
            {children}
        </tr>
    );
});
