import { Menu as BaseMenu } from "@base-ui/react/menu";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
} from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { FieldContextReset } from "../field/fieldContext";
import { Icon } from "../icon/Icon";
import styles from "./MenuSubmenu.module.scss";

type MenuSubmenuPositionerElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseMenu.Positioner>>;
type MenuSubmenuPopupElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseMenu.Popup>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type MenuSubmenuOwnerState = {
    disabled: boolean;
};

export interface MenuSubmenuSlots<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Chevron extends ElementType = "span",
    Positioner extends MenuSubmenuPositionerElement = typeof BaseMenu.Positioner,
    Popup extends MenuSubmenuPopupElement = typeof BaseMenu.Popup,
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconElement;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `chevron` slot.
     *
     * @defaultValue `span`
     */
    chevron?: Chevron;
    /**
     * Element for the `positioner` slot.
     *
     * @defaultValue base-ui `Menu.Positioner`
     */
    positioner?: Positioner;
    /**
     * Element for the `popup` slot.
     *
     * @defaultValue base-ui `Menu.Popup`
     */
    popup?: Popup;
}

export interface MenuSubmenuSlotProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Chevron extends ElementType = "span",
    Positioner extends MenuSubmenuPositionerElement = typeof BaseMenu.Positioner,
    Popup extends MenuSubmenuPopupElement = typeof BaseMenu.Popup,
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<MenuSubmenuOwnerState, IconElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<MenuSubmenuOwnerState, Label>;
    /** Props for the `chevron` slot. */
    chevron?: SlotPropsValue<MenuSubmenuOwnerState, Chevron>;
    /** Props for the `positioner` slot, which places the submenu next to its item. */
    positioner?: SlotPropsValue<MenuSubmenuOwnerState, Positioner>;
    /** Props for the `popup` slot, the submenu's surface. */
    popup?: SlotPropsValue<MenuSubmenuOwnerState, Popup>;
}

export interface MenuSubmenuProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Chevron extends ElementType = "span",
    Positioner extends MenuSubmenuPositionerElement = typeof BaseMenu.Positioner,
    Popup extends MenuSubmenuPopupElement = typeof BaseMenu.Popup,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The item's name, e.g. "Move to". */
    label: string;
    /** An icon before the label. */
    icon?: ReactNode;
    /** Whether the submenu is open. */
    open: boolean;
    /** Called when hover, click, the arrow keys, or Escape request to open or close the submenu. */
    onOpenChange: (open: boolean) => void;
    /**
     * Keeps the submenu from opening.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** The entries of the submenu. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: MenuSubmenuSlots<IconElement, Label, Chevron, Positioner, Popup>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: MenuSubmenuSlotProps<IconElement, Label, Chevron, Positioner, Popup>;
}

/**
 * An item of a `Menu` that opens a nested menu, on hover, click, or the arrow key towards it.
 */
export const MenuSubmenu: <
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Chevron extends ElementType = "span",
    Positioner extends MenuSubmenuPositionerElement = typeof BaseMenu.Positioner,
    Popup extends MenuSubmenuPopupElement = typeof BaseMenu.Popup,
>(
    props: MenuSubmenuProps<IconElement, Label, Chevron, Positioner, Popup> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function MenuSubmenu<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Chevron extends ElementType = "span",
    Positioner extends MenuSubmenuPositionerElement = typeof BaseMenu.Positioner,
    Popup extends MenuSubmenuPopupElement = typeof BaseMenu.Popup,
>(
    {
        label,
        children,
        icon,
        open,
        onOpenChange,
        disabled = false,
        className,
        slots,
        slotProps,
        ...restProps
    }: MenuSubmenuProps<IconElement, Label, Chevron, Positioner, Popup>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: MenuSubmenuOwnerState = { disabled };
    const { anchorRef, container } = useThemePortalContainer<HTMLElement>();

    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const ChevronSlot: ElementType = slots?.chevron ?? "span";
    const PositionerSlot: ElementType = slots?.positioner ?? BaseMenu.Positioner;
    const PopupSlot: ElementType = slots?.popup ?? BaseMenu.Popup;

    const iconProps = resolveSlotProps<MenuSubmenuOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<MenuSubmenuOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const chevronProps = resolveSlotProps<MenuSubmenuOwnerState, Chevron, "span">({
        ownProps: { className: styles.chevron, "aria-hidden": true },
        slotProps: slotProps?.chevron,
        ownerState,
    });
    const positionerProps = resolveSlotProps<MenuSubmenuOwnerState, Positioner, typeof BaseMenu.Positioner>({
        ownProps: {
            side: "inline-end",
            align: "start",
            sideOffset: 2,
            alignOffset: -6,
            collisionPadding: popupCollisionPadding,
            className: styles.positioner,
        },
        slotProps: slotProps?.positioner,
        ownerState,
    });
    const popupProps = resolveSlotProps<MenuSubmenuOwnerState, Popup, typeof BaseMenu.Popup>({
        ownProps: { className: styles.popup },
        slotProps: slotProps?.popup,
        ownerState,
    });

    return (
        <BaseMenu.SubmenuRoot open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)} disabled={ownerState.disabled}>
            <BaseMenu.SubmenuTrigger
                {...restProps}
                ref={(element: HTMLDivElement | null) => {
                    anchorRef(element);
                    if (typeof ref === "function") {
                        ref(element);
                    } else if (ref != null) {
                        ref.current = element;
                    }
                }}
                label={label}
                className={clsx(styles.root, className)}
            >
                {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
                <LabelSlot {...labelProps}>{label}</LabelSlot>
                <ChevronSlot {...chevronProps}>
                    <Icon name="chevron-right" />
                </ChevronSlot>
            </BaseMenu.SubmenuTrigger>
            <BaseMenu.Portal container={container}>
                <FieldContextReset>
                    <PositionerSlot {...positionerProps}>
                        <PopupSlot {...popupProps}>{children}</PopupSlot>
                    </PositionerSlot>
                </FieldContextReset>
            </BaseMenu.Portal>
        </BaseMenu.SubmenuRoot>
    );
});
