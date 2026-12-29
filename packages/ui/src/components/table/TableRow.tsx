import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import styles from "./TableRow.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableRowOwnerState = {
    selected: boolean;
    dropTarget: boolean;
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
    /**
     * Shows the row as the place where the dragged items go if the user drops them now, e.g. a folder in a list of files. Say where
     * they go in an announcement too: screen readers don't learn it from the row.
     *
     * @defaultValue `false`
     */
    dropTarget?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * A row of the table, which shows one item. A row that takes the focus itself, e.g. with `tabIndex={0}` in a list of files, shows a
 * focus ring around the whole row.
 */
export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(function TableRow(
    { children, selected, dropTarget, className, ...restProps },
    ref,
) {
    const ownerState: TableRowOwnerState = { selected: selected === true, dropTarget: dropTarget === true };

    return (
        <tr
            {...restProps}
            ref={ref}
            data-selected={ownerState.selected ? "" : undefined}
            data-droptarget={ownerState.dropTarget ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            {children}
        </tr>
    );
});
