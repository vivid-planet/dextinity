import { Button as BaseButton } from "@base-ui/react/button";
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

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import type { IconName } from "../icon/iconRegistry";
import styles from "./Toast.module.scss";

export type ToastColor = "success" | "error" | "warning" | "info";

type ToastActionElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseButton>>;

export interface ToastAction {
    /** The action, as a verb, e.g. "Undo". */
    label: string;
    /** Called when the action is clicked. */
    onClick: () => void;
}

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ToastOwnerState = {
    color: ToastColor;
};

export interface ToastSlots<
    IconSlotElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ToastActionElement = typeof BaseButton,
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: IconSlotElement;
    /**
     * Element for the `message` slot.
     *
     * @defaultValue `span`
     */
    message?: Message;
    /**
     * Element for the `action` slot.
     *
     * @defaultValue base-ui `Button`
     */
    action?: Action;
}

export interface ToastSlotProps<
    IconSlotElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ToastActionElement = typeof BaseButton,
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<ToastOwnerState, IconSlotElement>;
    /** Props for the `message` slot. */
    message?: SlotPropsValue<ToastOwnerState, Message>;
    /** Props for the `action` slot. */
    action?: SlotPropsValue<ToastOwnerState, Action>;
}

export interface ToastProps<
    IconSlotElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ToastActionElement = typeof BaseButton,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "color"> {
    /** The result, not the process: "Saved – the change is live", not "Saving …". */
    message: string;
    /**
     * Sets the icon and its color: `success` confirms, `error` reports a failure, `warning` points out something to look at although the action went through, `info` informs.
     *
     * @defaultValue `"success"`
     */
    color?: ToastColor;
    /** Replaces the icon of the color. */
    icon?: ReactNode;
    /** One action, usually "Undo", offered instead of asking for confirmation up front. */
    action?: ToastAction;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: ToastSlots<IconSlotElement, Message, Action>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ToastSlotProps<IconSlotElement, Message, Action>;
}

const colorIcons: Record<ToastColor, IconName> = {
    success: "check",
    error: "alert",
    warning: "warning-triangle",
    info: "info",
};

/**
 * Confirms an action briefly, and offers to undo it instead of asking first. Show toasts with `ToastViewport`.
 */
export const Toast: <
    IconSlotElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ToastActionElement = typeof BaseButton,
>(
    props: ToastProps<IconSlotElement, Message, Action> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Toast<
    IconSlotElement extends ElementType = "span",
    Message extends ElementType = "span",
    Action extends ToastActionElement = typeof BaseButton,
>(
    { message, color = "success", icon, action, className, slots, slotProps, ...restProps }: ToastProps<IconSlotElement, Message, Action>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: ToastOwnerState = { color };

    const IconSlot: ElementType = slots?.icon ?? "span";
    const MessageSlot: ElementType = slots?.message ?? "span";
    const ActionSlot: ElementType = slots?.action ?? BaseButton;

    const iconProps = resolveSlotProps<ToastOwnerState, IconSlotElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const messageProps = resolveSlotProps<ToastOwnerState, Message, "span">({
        ownProps: { className: styles.message },
        slotProps: slotProps?.message,
        ownerState,
    });
    const actionProps = resolveSlotProps<ToastOwnerState, Action, typeof BaseButton>({
        ownProps: { className: styles.action, onClick: action?.onClick },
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
            <MessageSlot {...messageProps}>{message}</MessageSlot>
            {action != null && <ActionSlot {...actionProps}>{action.label}</ActionSlot>}
        </div>
    );
});
