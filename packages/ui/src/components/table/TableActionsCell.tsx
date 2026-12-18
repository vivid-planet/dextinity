"use client";

import { clsx } from "clsx";
import { forwardRef, type ReactNode, type TdHTMLAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { IconButton } from "../iconButton/IconButton";
import { Menu, type MenuProps } from "../menu/Menu";
import styles from "./TableActionsCell.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableActionsCellOwnerState = {
    /** The menu of the row's actions is open. */
    open: boolean;
};

export interface TableActionsCellSlotProps {
    /** Props for the `trigger` slot, the button that opens the menu. */
    trigger?: SlotPropsValue<TableActionsCellOwnerState, typeof IconButton>;
    /** Props for the menu, e.g. its `placement`. */
    menu?: Partial<Omit<MenuProps, "trigger" | "children" | "open" | "onOpenChange">>;
}

export interface TableActionsCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "className" | "children"> {
    /** The accessible name and tooltip of the button, naming the row, e.g. "Actions for Senior UX Designer". */
    label: string;
    /** The row's actions: `MenuItem`, `MenuLinkItem`, `MenuSeparator`, and the other entries of a `Menu`. */
    children: ReactNode;
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the menu requests to open or close. */
    onOpenChange: (open: boolean) => void;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableActionsCellSlotProps;
}

/**
 * The last cell of a row, with a menu of the row's actions. Give its column the width `--dextinity-table-root-actions-column-width`:
 *
 * ```tsx
 * <TableRoot columnWidths={[{ minWidth: 200 }, { width: "var(--dextinity-table-root-actions-column-width)" }]}>
 * ```
 */
export const TableActionsCell = forwardRef<HTMLTableCellElement, TableActionsCellProps>(function TableActionsCell(
    { label, children, open, onOpenChange, className, slotProps, ...restProps },
    ref,
) {
    const ownerState: TableActionsCellOwnerState = { open };

    const triggerProps = resolveSlotProps<TableActionsCellOwnerState, typeof IconButton, typeof IconButton>({
        ownProps: { "aria-label": label, variant: "text", color: "secondary", size: "small", className: styles.trigger },
        slotProps: slotProps?.trigger,
        ownerState,
    });

    return (
        <td {...restProps} ref={ref} data-open={ownerState.open ? "" : undefined} className={clsx(styles.root, className)}>
            <Menu
                placement="bottom-end"
                {...slotProps?.menu}
                open={open}
                onOpenChange={onOpenChange}
                trigger={
                    <IconButton {...triggerProps}>
                        <Icon name="more-horizontal" />
                    </IconButton>
                }
            >
                {children}
            </Menu>
        </td>
    );
});
