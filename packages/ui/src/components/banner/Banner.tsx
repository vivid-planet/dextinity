import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import styles from "./Banner.module.scss";

type BannerColor = "warning" | "error" | "info";

const colorIcons: Record<BannerColor, IconName> = {
    warning: "warning-triangle",
    error: "alert",
    info: "info",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BannerOwnerState = {
    color: BannerColor;
};

export interface BannerSlots<IconElement extends ElementType = "span", Message extends ElementType = "span", Action extends ElementType = "span"> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconElement;
    /**
     * Element for the `message` slot.
     *
     * @defaultValue `span`
     */
    message?: Message;
    /**
     * Element for the `action` slot.
     *
     * @defaultValue `span`
     */
    action?: Action;
}

export interface BannerSlotProps<
    IconElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ElementType = "span",
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<BannerOwnerState, IconElement>;
    /** Props for the `message` slot. */
    message?: SlotPropsValue<BannerOwnerState, Message>;
    /** Props for the `action` slot. */
    action?: SlotPropsValue<BannerOwnerState, Action>;
}

export interface BannerProps<
    IconElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ElementType = "span",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "color"> {
    /**
     * `warning` for a passing problem the page can live with (announced politely), `error` for one that blocks work (announced
     * at once), `info` for a notice.
     *
     * @defaultValue `"warning"`
     */
    color?: BannerColor;
    /** Replaces the icon of the color. */
    icon?: ReactNode;
    /** The way out, usually a small `Button` such as "Try again". */
    action?: ReactNode;
    /** What is wrong and what happens now, e.g. "No connection. Changes stay here until they are saved." */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BannerSlots<IconElement, Message, Action>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BannerSlotProps<IconElement, Message, Action>;
}

/**
 * A message above the content about the whole page, e.g. a lost connection. Field errors stay at the field, action results go in
 * a toast.
 */
export const Banner: <IconElement extends ElementType = "span", Message extends ElementType = "span", Action extends ElementType = "span">(
    props: BannerProps<IconElement, Message, Action> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Banner<
    IconElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ElementType = "span",
>(
    { children, color = "warning", icon, action, className, slots, slotProps, ...restProps }: BannerProps<IconElement, Message, Action>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: BannerOwnerState = { color };

    const IconSlot: ElementType = slots?.icon ?? "span";
    const MessageSlot: ElementType = slots?.message ?? "span";
    const ActionSlot: ElementType = slots?.action ?? "span";

    const iconProps = resolveSlotProps<BannerOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const messageProps = resolveSlotProps<BannerOwnerState, Message, "span">({
        ownProps: { className: styles.message },
        slotProps: slotProps?.message,
        ownerState,
    });
    const actionProps = resolveSlotProps<BannerOwnerState, Action, "span">({
        ownProps: { className: styles.action },
        slotProps: slotProps?.action,
        ownerState,
    });

    return (
        <div
            role={ownerState.color === "error" ? "alert" : "status"}
            {...restProps}
            ref={ref}
            data-color={ownerState.color}
            className={clsx(styles.root, className)}
        >
            <IconSlot {...iconProps}>{icon ?? <Icon name={colorIcons[ownerState.color]} />}</IconSlot>
            <MessageSlot {...messageProps}>{children}</MessageSlot>
            {action != null && <ActionSlot {...actionProps}>{action}</ActionSlot>}
        </div>
    );
});
