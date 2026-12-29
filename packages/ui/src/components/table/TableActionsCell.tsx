import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
    type TdHTMLAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import { Menu, type MenuProps } from "../menu/Menu";
import styles from "./TableActionsCell.module.scss";

type TableActionsCellTriggerElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "size" | "aria-label">>;
type TableActionsCellMenuElement = ElementType<Pick<MenuProps, "trigger" | "open" | "onOpenChange" | "placement" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableActionsCellOwnerState = {
    /** The menu of the row's actions is open. */
    open: boolean;
};

export interface TableActionsCellSlots<
    Trigger extends TableActionsCellTriggerElement = JSXElementConstructor<IconButtonProps>,
    MenuElement extends TableActionsCellMenuElement = JSXElementConstructor<MenuProps>,
> {
    /**
     * Element for the `trigger` slot.
     *
     * @defaultValue `IconButton`
     */
    trigger?: Trigger;
    /**
     * Element for the `menu` slot.
     *
     * @defaultValue `Menu`
     */
    menu?: MenuElement;
}

export interface TableActionsCellSlotProps<
    Trigger extends TableActionsCellTriggerElement = JSXElementConstructor<IconButtonProps>,
    MenuElement extends TableActionsCellMenuElement = JSXElementConstructor<MenuProps>,
> {
    /** Props for the `trigger` slot, the button that opens the menu. */
    trigger?: SlotPropsValue<TableActionsCellOwnerState, Trigger>;
    /** Props for the menu, e.g. its `placement`. */
    menu?: Partial<Omit<ComponentPropsWithRef<MenuElement>, "trigger" | "children" | "open" | "onOpenChange">>;
}

export interface TableActionsCellProps<
    Trigger extends TableActionsCellTriggerElement = JSXElementConstructor<IconButtonProps>,
    MenuElement extends TableActionsCellMenuElement = JSXElementConstructor<MenuProps>,
> extends Omit<TdHTMLAttributes<HTMLTableCellElement>, "className" | "children"> {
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
    /** Sets which element a named inner part renders as. */
    slots?: TableActionsCellSlots<Trigger, MenuElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableActionsCellSlotProps<Trigger, MenuElement>;
}

/**
 * The last cell of a row, with a menu of the row's actions. Give its column the width `--dextinity-table-root-actions-column-width`:
 *
 * ```tsx
 * <TableRoot columnWidths={[{ minWidth: 200 }, { width: "var(--dextinity-table-root-actions-column-width)" }]}>
 * ```
 */
export const TableActionsCell: <
    Trigger extends TableActionsCellTriggerElement = JSXElementConstructor<IconButtonProps>,
    MenuElement extends TableActionsCellMenuElement = JSXElementConstructor<MenuProps>,
>(
    props: TableActionsCellProps<Trigger, MenuElement> & RefAttributes<HTMLTableCellElement>,
) => ReactNode = forwardRef(function TableActionsCell<
    Trigger extends TableActionsCellTriggerElement = JSXElementConstructor<IconButtonProps>,
    MenuElement extends TableActionsCellMenuElement = JSXElementConstructor<MenuProps>,
>(
    { label, children, open, onOpenChange, className, slots, slotProps, ...restProps }: TableActionsCellProps<Trigger, MenuElement>,
    ref: ForwardedRef<HTMLTableCellElement>,
) {
    const ownerState: TableActionsCellOwnerState = { open };

    const TriggerSlot: ElementType = slots?.trigger ?? IconButton;
    const MenuSlot: ElementType = slots?.menu ?? Menu;

    const triggerProps = resolveSlotProps<TableActionsCellOwnerState, Trigger, typeof IconButton>({
        ownProps: { "aria-label": label, variant: "text", color: "secondary", size: "small", className: styles.trigger },
        slotProps: slotProps?.trigger,
        ownerState,
    });

    return (
        <td {...restProps} ref={ref} data-open={ownerState.open ? "" : undefined} className={clsx(styles.root, className)}>
            <MenuSlot
                placement="bottom-end"
                {...slotProps?.menu}
                open={open}
                onOpenChange={onOpenChange}
                trigger={
                    <TriggerSlot {...triggerProps}>
                        <Icon name="more-horizontal" />
                    </TriggerSlot>
                }
            >
                {children}
            </MenuSlot>
        </td>
    );
});
