import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode } from "react";

import styles from "./TableBody.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableBodyOwnerState = Record<string, never>;

export interface TableBodyProps extends Omit<HTMLAttributes<HTMLTableSectionElement>, "className" | "children"> {
    /** The rows of the table. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * Holds the rows of a table, below the header row when there is one.
 */
export const TableBody = forwardRef<HTMLTableSectionElement, TableBodyProps>(function TableBody({ children, className, ...restProps }, ref) {
    return (
        <tbody {...restProps} ref={ref} className={clsx(styles.root, className)}>
            {children}
        </tbody>
    );
});
