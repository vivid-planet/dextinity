import { Button as BaseButton } from "@base-ui/react/button";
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
    type SyntheticEvent,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useAriaKeyShortcuts } from "../keyboardShortcut/useAriaKeyShortcuts";
import { Spinner } from "../spinner/Spinner";
import { Tooltip, type TooltipProps } from "../tooltip/Tooltip";
import styles from "./IconButton.module.scss";

type IconButtonVariant = "contained" | "outlined" | "text";
type IconButtonColor = "primary" | "secondary" | "error" | "success";
type IconButtonSize = "default" | "small";
type IconButtonTooltipElement = ElementType<Pick<TooltipProps, "content" | "keyboardShortcut" | "children">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type IconButtonOwnerState = {
    variant: IconButtonVariant;
    color: IconButtonColor;
    size: IconButtonSize;
    disabled: boolean;
    loading: boolean;
};

export interface IconButtonSlots<
    Icon extends ElementType,
    LoadingSpinner extends ElementType,
    TooltipElement extends IconButtonTooltipElement = JSXElementConstructor<TooltipProps>,
> {
    /**
     * Element for the `icon` slot.
     *
     * @defaultValue `span`
     */
    icon?: Icon;
    /**
     * Element for the `loadingSpinner` slot.
     *
     * @defaultValue `Spinner`
     */
    loadingSpinner?: LoadingSpinner;
    /**
     * Element for the `tooltip` slot.
     *
     * @defaultValue `Tooltip`
     */
    tooltip?: TooltipElement;
}

export interface IconButtonSlotProps<
    Icon extends ElementType,
    LoadingSpinner extends ElementType,
    TooltipElement extends IconButtonTooltipElement = JSXElementConstructor<TooltipProps>,
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<IconButtonOwnerState, Icon>;
    /** Props for the `loadingSpinner` slot. */
    loadingSpinner?: SlotPropsValue<IconButtonOwnerState, LoadingSpinner>;
    /** Props for the tooltip, e.g. its `placement`. */
    tooltip?: Partial<Omit<ComponentPropsWithRef<TooltipElement>, "content" | "children" | "keyboardShortcut">>;
}

export interface IconButtonProps<
    Icon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
    TooltipElement extends IconButtonTooltipElement = JSXElementConstructor<TooltipProps>,
> extends Omit<BaseButton.Props, "className" | "children" | "ref"> {
    /** Names the action, since the button shows no text. It is also shown as the button's tooltip, e.g. "More actions". */
    "aria-label": string;
    /** A keyboard shortcut for the action, shown in the tooltip, in the notation of `useKeyboardShortcut`, e.g. `"mod+s"`. */
    keyboardShortcut?: string;
    /**
     * Visual emphasis: `contained` for the main action, `outlined` where the button stands alone on a surface, and `text` for toolbars
     * and rows.
     *
     * @defaultValue `"contained"`
     */
    variant?: IconButtonVariant;
    /**
     * Use `error` for destructive actions and `success` for confirming ones, `secondary` for neutral ones, e.g. in toolbars and rows.
     *
     * @defaultValue `"primary"`
     */
    color?: IconButtonColor;
    /**
     * `small` in table rows, tree rows, and dense panels.
     *
     * @defaultValue `"default"`
     */
    size?: IconButtonSize;
    /**
     * Prevents interaction with the button.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * The button's behavior in a form: `submit` submits it, `reset` resets it.
     *
     * @defaultValue `"button"`
     */
    type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
    /** Called when the button is clicked. */
    onClick?: BaseButton.Props["onClick"];
    /**
     * Shows a spinner in place of the icon and ignores clicks.
     *
     * @defaultValue `false`
     */
    loading?: boolean;
    /** The icon to show, e.g. `<Icon name="more-horizontal" />`. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: IconButtonSlots<Icon, LoadingSpinner, TooltipElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: IconButtonSlotProps<Icon, LoadingSpinner, TooltipElement>;
}

function preventDefault(event: SyntheticEvent) {
    event.preventDefault();
}

/**
 * A button that shows only an icon, for actions that are clear without text. Its accessible name is also its tooltip, so every
 * icon-only action explains itself.
 */
export const IconButton: <
    Icon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
    TooltipElement extends IconButtonTooltipElement = JSXElementConstructor<TooltipProps>,
>(
    props: IconButtonProps<Icon, LoadingSpinner, TooltipElement> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function IconButton<
    Icon extends ElementType = "span",
    LoadingSpinner extends ElementType = typeof Spinner,
    TooltipElement extends IconButtonTooltipElement = JSXElementConstructor<TooltipProps>,
>(
    {
        disabled,
        loading,
        type = "button",
        variant = "contained",
        color = "primary",
        size = "default",
        keyboardShortcut,
        className,
        slots,
        slotProps,
        children,
        onClick,
        "aria-label": ariaLabel,
        ...restProps
    }: IconButtonProps<Icon, LoadingSpinner, TooltipElement>,
    ref: ForwardedRef<HTMLButtonElement>,
) {
    const ariaKeyShortcutsValue = useAriaKeyShortcuts(keyboardShortcut);
    const ownerState: IconButtonOwnerState = { variant, color, size, disabled: disabled === true, loading: loading === true };

    const IconSlot: ElementType = slots?.icon ?? "span";
    const LoadingSpinnerSlot: ElementType = slots?.loadingSpinner ?? Spinner;
    const TooltipSlot: ElementType = slots?.tooltip ?? Tooltip;

    const iconProps = resolveSlotProps<IconButtonOwnerState, Icon, "span">({
        ownProps: { className: styles.icon },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const loadingSpinnerProps = resolveSlotProps<IconButtonOwnerState, LoadingSpinner, typeof Spinner>({
        ownProps: { className: styles.loadingSpinner },
        slotProps: slotProps?.loadingSpinner,
        ownerState,
    });

    return (
        <TooltipSlot {...slotProps?.tooltip} content={ariaLabel} keyboardShortcut={keyboardShortcut}>
            <BaseButton
                {...restProps}
                ref={ref}
                type={restProps.nativeButton === false ? undefined : type}
                aria-label={ariaLabel}
                aria-keyshortcuts={restProps["aria-keyshortcuts"] ?? ariaKeyShortcutsValue}
                disabled={ownerState.disabled}
                data-variant={ownerState.variant}
                data-color={ownerState.color}
                data-size={ownerState.size}
                data-loading={ownerState.loading ? "" : undefined}
                aria-busy={ownerState.loading || undefined}
                onClick={ownerState.loading ? preventDefault : onClick}
                className={clsx(styles.root, className)}
            >
                {ownerState.loading ? <LoadingSpinnerSlot {...loadingSpinnerProps} /> : <IconSlot {...iconProps}>{children}</IconSlot>}
            </BaseButton>
        </TooltipSlot>
    );
});
