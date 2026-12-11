import { Menu as BaseMenu } from "@base-ui/react/menu";
import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type ReactNode, type RefAttributes, useId } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { KeyboardShortcut, type KeyboardShortcutProps } from "../keyboardShortcut/KeyboardShortcut";
import { useAriaKeyShortcuts } from "../keyboardShortcut/useAriaKeyShortcuts";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./MenuItem.module.scss";

type MenuItemColor = "default" | "error";

type MenuItemKeyboardShortcutElement = ElementType<Pick<KeyboardShortcutProps, "shortcut" | "platform">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type MenuItemOwnerState = {
    color: MenuItemColor;
    disabled: boolean;
};

export interface MenuItemSlots<
    IconElement extends ElementType,
    Label extends ElementType = "span",
    KeyboardShortcutElement extends MenuItemKeyboardShortcutElement = typeof KeyboardShortcut,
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
     * Element for the `keyboardShortcut` slot.
     *
     * @defaultValue `KeyboardShortcut`
     */
    keyboardShortcut?: KeyboardShortcutElement;
}

export interface MenuItemSlotProps<
    IconElement extends ElementType,
    Label extends ElementType = "span",
    KeyboardShortcutElement extends MenuItemKeyboardShortcutElement = typeof KeyboardShortcut,
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<MenuItemOwnerState, IconElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<MenuItemOwnerState, Label>;
    /** Props for the `keyboardShortcut` slot. */
    keyboardShortcut?: SlotPropsValue<MenuItemOwnerState, KeyboardShortcutElement>;
}

export interface MenuItemProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    KeyboardShortcutElement extends MenuItemKeyboardShortcutElement = typeof KeyboardShortcut,
> extends Omit<BaseMenu.Item.Props, "className" | "children" | "label" | "render"> {
    /** The action, as a verb, e.g. "Duplicate". */
    label: string;
    /** An icon before the label, e.g. `<Icon name="copy" />`. */
    icon?: ReactNode;
    /** The keyboard shortcut of the action, shown at the end, in the notation of `useKeyboardShortcut`, e.g. `"mod+d"`. */
    keyboardShortcut?: string;
    /** Runs the action on click, Enter, and Space; the menu then closes. */
    onClick?: BaseMenu.Item.Props["onClick"];
    /**
     * `error` for destructive actions, e.g. Delete. Put them last, after a separator.
     *
     * @defaultValue `"default"`
     */
    color?: MenuItemColor;
    /**
     * Keeps the item from being selected; keyboard navigation still reaches it.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Why the item is disabled, e.g. "Only admins can delete pages". Shown in a tooltip and read with the item, so people know what to
     * change instead of guessing.
     */
    disabledReason?: string;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: MenuItemSlots<IconElement, Label, KeyboardShortcutElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: MenuItemSlotProps<IconElement, Label, KeyboardShortcutElement>;
}

/**
 * An action in a `Menu`.
 */
export const MenuItem: <
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    KeyboardShortcutElement extends MenuItemKeyboardShortcutElement = typeof KeyboardShortcut,
>(
    props: MenuItemProps<IconElement, Label, KeyboardShortcutElement> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function MenuItem<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    KeyboardShortcutElement extends MenuItemKeyboardShortcutElement = typeof KeyboardShortcut,
>(
    {
        label,
        icon,
        keyboardShortcut,
        color = "default",
        disabled = false,
        disabledReason,
        className,
        slots,
        slotProps,
        ...restProps
    }: MenuItemProps<IconElement, Label, KeyboardShortcutElement>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: MenuItemOwnerState = { color, disabled };
    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const KeyboardShortcutSlot: ElementType = slots?.keyboardShortcut ?? KeyboardShortcut;
    const reasonId = useId();
    const showsReason = ownerState.disabled && disabledReason != null;

    const iconProps = resolveSlotProps<MenuItemOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<MenuItemOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const keyboardShortcutProps = resolveSlotProps<MenuItemOwnerState, KeyboardShortcutElement, typeof KeyboardShortcut>({
        // The shortcut is announced through `aria-keyshortcuts`, so the item's name stays its label
        ownProps: { className: styles.keyboardShortcut, shortcut: keyboardShortcut, "aria-hidden": true },
        slotProps: slotProps?.keyboardShortcut,
        ownerState,
    });

    const ariaKeyShortcutsValue = useAriaKeyShortcuts(keyboardShortcutProps.shortcut, keyboardShortcutProps.platform);

    const item = (
        <BaseMenu.Item
            {...restProps}
            ref={ref}
            label={label}
            aria-keyshortcuts={restProps["aria-keyshortcuts"] ?? ariaKeyShortcutsValue}
            disabled={ownerState.disabled}
            aria-describedby={showsReason ? reasonId : restProps["aria-describedby"]}
            data-color={ownerState.color}
            className={clsx(styles.root, className)}
        >
            {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
            <LabelSlot {...labelProps}>{label}</LabelSlot>
            {keyboardShortcut != null && <KeyboardShortcutSlot {...keyboardShortcutProps} />}
        </BaseMenu.Item>
    );

    return showsReason ? (
        <>
            <Tooltip content={disabledReason} placement="right">
                {item}
            </Tooltip>
            <span id={reasonId} hidden>
                {disabledReason}
            </span>
        </>
    ) : (
        item
    );
});
