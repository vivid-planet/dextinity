import { clsx } from "clsx";
import { type ButtonHTMLAttributes, forwardRef, type MouseEvent, type ReactNode } from "react";

import styles from "./TableRowButton.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableRowButtonOwnerState = Record<string, never>;

export interface TableRowButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "type" | "disabled"> {
    /** Called when the row is clicked, e.g. to open the item in a `Drawer`. */
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
    /** The button text, usually the item's title. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
}

/**
 * Opens the row's item where it has no page, e.g. in a `Drawer`. A click anywhere in the row presses the button. Use one per row, and
 * do not position an element between the cell and the button, e.g. with `position: relative`.
 */
export const TableRowButton = forwardRef<HTMLButtonElement, TableRowButtonProps>(function TableRowButton({ children, className, ...restProps }, ref) {
    return (
        <button {...restProps} ref={ref} type="button" className={clsx(styles.root, className)}>
            {children}
        </button>
    );
});
