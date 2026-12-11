import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar";
import { clsx } from "clsx";
import {
    type ButtonHTMLAttributes,
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Menu, type MenuPlacement, type MenuProps } from "../menu/Menu";
import styles from "./ToolbarMenu.module.scss";

type ToolbarMenuMenuElement = ElementType<Pick<MenuProps, "trigger" | "open" | "onOpenChange" | "placement" | "disabled" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ToolbarMenuOwnerState = {
    open: boolean;
    disabled: boolean;
};

export interface ToolbarMenuSlots<
    IconSlotElement extends ElementType = "span",
    Label extends ElementType = "span",
    MenuElement extends ToolbarMenuMenuElement = JSXElementConstructor<MenuProps>,
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconSlotElement;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `menu` slot.
     *
     * @defaultValue `Menu`
     */
    menu?: MenuElement;
}

export interface ToolbarMenuSlotProps<
    IconSlotElement extends ElementType = "span",
    Label extends ElementType = "span",
    MenuElement extends ToolbarMenuMenuElement = JSXElementConstructor<MenuProps>,
> {
    /** Props for the `icon` slot, before the label. */
    icon?: SlotPropsValue<ToolbarMenuOwnerState, IconSlotElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<ToolbarMenuOwnerState, Label>;
    /** Props for the menu, e.g. its `className`. */
    menu?: Partial<Omit<ComponentPropsWithRef<MenuElement>, "trigger" | "children" | "open" | "onOpenChange" | "placement" | "disabled">>;
}

export interface ToolbarMenuProps<
    IconSlotElement extends ElementType = "span",
    Label extends ElementType = "span",
    MenuElement extends ToolbarMenuMenuElement = JSXElementConstructor<MenuProps>,
> extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "disabled" | "aria-label"> {
    /** The trigger's visible text, usually the current choice, e.g. "Paragraph". */
    label?: ReactNode;
    /** An icon before the label, e.g. `<Icon name="plus" />`. */
    icon?: ReactNode;
    /** The accessible name of the trigger. Required without a text `label`, e.g. "Insert". */
    "aria-label"?: string;
    /** Whether the menu is open. */
    open: boolean;
    /** Called when the trigger, an item, Escape, or a click outside requests to open or close the menu. */
    onOpenChange: (open: boolean) => void;
    /**
     * The preferred position next to the trigger.
     *
     * @defaultValue `"bottom-start"`
     */
    placement?: MenuPlacement;
    /**
     * Prevents opening the menu. The trigger stays focusable inside the toolbar.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** The entries: `MenuItem`, `MenuRadioGroup`, `MenuGroup`, `MenuSeparator`, and `MenuSubmenu`. */
    children: ReactNode;
    /** Added alongside the component's own classes, on the trigger. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ToolbarMenuSlots<IconSlotElement, Label, MenuElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ToolbarMenuSlotProps<IconSlotElement, Label, MenuElement>;
}

/**
 * A trigger in a `Toolbar` that opens a menu, e.g. the text style of an editor or an insert menu.
 */
export const ToolbarMenu: <
    IconSlotElement extends ElementType = "span",
    Label extends ElementType = "span",
    MenuElement extends ToolbarMenuMenuElement = JSXElementConstructor<MenuProps>,
>(
    props: ToolbarMenuProps<IconSlotElement, Label, MenuElement> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function ToolbarMenu<
    IconSlotElement extends ElementType = "span",
    Label extends ElementType = "span",
    MenuElement extends ToolbarMenuMenuElement = JSXElementConstructor<MenuProps>,
>(
    {
        children,
        label,
        icon,
        "aria-label": ariaLabel,
        open,
        onOpenChange,
        placement,
        disabled = false,
        className,
        slots,
        slotProps,
        ...restProps
    }: ToolbarMenuProps<IconSlotElement, Label, MenuElement>,
    ref: ForwardedRef<HTMLButtonElement>,
) {
    const ownerState: ToolbarMenuOwnerState = { open, disabled };

    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const MenuSlot: ElementType = slots?.menu ?? Menu;

    const iconProps = resolveSlotProps<ToolbarMenuOwnerState, IconSlotElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<ToolbarMenuOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });

    return (
        <MenuSlot
            {...slotProps?.menu}
            open={open && !disabled}
            onOpenChange={(nextOpen: boolean) => onOpenChange(nextOpen && !disabled)}
            placement={placement}
            disabled={ownerState.disabled}
            trigger={
                <BaseToolbar.Button
                    {...restProps}
                    ref={ref}
                    type="button"
                    disabled={ownerState.disabled}
                    aria-label={ariaLabel}
                    data-open={ownerState.open ? "" : undefined}
                    className={clsx(styles.root, className)}
                >
                    {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
                    {label != null && <LabelSlot {...labelProps}>{label}</LabelSlot>}
                    <Icon name="chevron-down" className={styles.chevron} />
                </BaseToolbar.Button>
            }
        >
            {children}
        </MenuSlot>
    );
});
