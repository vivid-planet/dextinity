import { Menu as BaseMenu } from "@base-ui/react/menu";
import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type MouseEvent, type ReactNode, type RefAttributes } from "react";

import { isModifiedClick } from "../../utils/modifiedClick";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./MenuLinkItem.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type MenuLinkItemOwnerState = Record<string, never>;

export interface MenuLinkItemSlots<IconElement extends ElementType = "span", Label extends ElementType = "span"> {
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
}

export interface MenuLinkItemSlotProps<IconElement extends ElementType = "span", Label extends ElementType = "span"> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<MenuLinkItemOwnerState, IconElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<MenuLinkItemOwnerState, Label>;
}

export interface MenuLinkItemProps<IconElement extends ElementType = "span", Label extends ElementType = "span"> extends Omit<
    BaseMenu.LinkItem.Props,
    "className" | "children" | "label" | "onClick"
> {
    /** Where the link leads, e.g. "Careers". */
    label: string;
    /** The destination. */
    href?: string;
    /**
     * Called when the link is chosen, e.g. to navigate with the router, instead of following `href`. A click with a modifier key or
     * the middle button still follows the link, e.g. into a new tab.
     */
    onClick?: () => void;
    /** An icon before the label, e.g. `<Icon name="sitemap" />`. */
    icon?: ReactNode;
    /**
     * Whether choosing the link closes the menu.
     *
     * @defaultValue `true`
     */
    closeOnClick?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: MenuLinkItemSlots<IconElement, Label>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: MenuLinkItemSlotProps<IconElement, Label>;
    /** Replaces the rendered `<a>` element, e.g. with a router's link component, which receives the link's props. */
    render?: BaseMenu.LinkItem.Props["render"];
}

/**
 * A link in a `Menu`, e.g. to a level collapsed out of the breadcrumbs: it opens in place, and in a new tab with a modifier key, the
 * middle button, or the browser's context menu.
 */
export const MenuLinkItem: <IconElement extends ElementType = "span", Label extends ElementType = "span">(
    props: MenuLinkItemProps<IconElement, Label> & RefAttributes<HTMLAnchorElement>,
) => ReactNode = forwardRef(function MenuLinkItem<IconElement extends ElementType = "span", Label extends ElementType = "span">(
    { label, href, onClick, icon, closeOnClick = true, className, slots, slotProps, ...restProps }: MenuLinkItemProps<IconElement, Label>,
    ref: ForwardedRef<HTMLAnchorElement>,
) {
    const ownerState: MenuLinkItemOwnerState = {};

    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";

    const iconProps = resolveSlotProps<MenuLinkItemOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<MenuLinkItemOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });

    return (
        <BaseMenu.LinkItem
            {...restProps}
            ref={ref}
            href={href}
            label={label}
            closeOnClick={closeOnClick}
            className={clsx(styles.root, className)}
            onClick={
                onClick == null
                    ? undefined
                    : (event: MouseEvent<HTMLAnchorElement>) => {
                          if (isModifiedClick(event)) {
                              return;
                          }
                          event.preventDefault();
                          onClick();
                      }
            }
        >
            {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
            <LabelSlot {...labelProps}>{label}</LabelSlot>
        </BaseMenu.LinkItem>
    );
});
