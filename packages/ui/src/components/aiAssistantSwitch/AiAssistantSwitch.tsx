import { clsx } from "clsx";
import {
    type ButtonHTMLAttributes,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { useAppShellContext } from "../appShell/appShellContext";
import { Icon } from "../icon/Icon";
import { useAriaKeyShortcuts } from "../keyboardShortcut/useAriaKeyShortcuts";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./AiAssistantSwitch.module.scss";

export interface AiAssistantSwitchLabels {
    /** The visible label, the accessible name, and the tooltip. */
    label: string;
}

const defaultLabels: AiAssistantSwitchLabels = {
    label: "AI assistant",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type AiAssistantSwitchOwnerState = {
    /** Whether the assistant is shown. */
    checked: boolean;
    /** Shows only the icon and the switch. */
    iconOnly: boolean;
};

export interface AiAssistantSwitchSlots<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Track extends ElementType = "span",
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
     * Element for the `track` slot.
     *
     * @defaultValue `span`
     */
    track?: Track;
}

export interface AiAssistantSwitchSlotProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Track extends ElementType = "span",
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<AiAssistantSwitchOwnerState, IconElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<AiAssistantSwitchOwnerState, Label>;
    /** Props for the `track` slot, the mini switch. */
    track?: SlotPropsValue<AiAssistantSwitchOwnerState, Track>;
}

export interface AiAssistantSwitchProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Track extends ElementType = "span",
> extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "type" | "role" | "aria-checked" | "onChange"> {
    /** Whether the assistant is shown. Inside `AppShell`, leave it unset: the switch follows the shell's assistant. */
    checked?: boolean;
    /** Called to show or hide the assistant. Inside `AppShell`, leave it unset. */
    onChange?: (checked: boolean) => void;
    /** Shows only the icon and the switch. Inside `AppShell`, leave it unset: the label is hidden on narrow windows. */
    iconOnly?: boolean;
    /**
     * The icon before the label. The AI icon is still being decided, so apps should pass it from one place.
     *
     * @defaultValue `<Icon name="spark" />`
     */
    icon?: ReactNode;
    /**
     * The keyboard shortcut shown in the tooltip, in the notation of `useKeyboardShortcut`. It only shows the hint; `AppShell`
     * listens to the shortcut. Inside `AppShell`, leave it unset: the switch names the shortcut only while the shell listens to it.
     *
     * @defaultValue `"mod+j"` outside `AppShell`
     */
    keyboardShortcut?: string;
    /** The built-in texts. */
    labels?: Partial<AiAssistantSwitchLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: AiAssistantSwitchSlots<IconElement, Label, Track>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: AiAssistantSwitchSlotProps<IconElement, Label, Track>;
}

/**
 * Shows and hides the AI assistant, as a pill with an icon, a label and a mini switch, so the state is visible at all times. Place it
 * in the `TopBar`'s `assistantSwitch`, and leave it out for users without the right to use the assistant. On narrow windows it
 * shows only the icon and the switch.
 */
export const AiAssistantSwitch: <IconElement extends ElementType = "span", Label extends ElementType = "span", Track extends ElementType = "span">(
    props: AiAssistantSwitchProps<IconElement, Label, Track> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function AiAssistantSwitch<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Track extends ElementType = "span",
>(
    {
        checked: checkedProp,
        onChange: onChangeProp,
        iconOnly: iconOnlyProp,
        icon = <Icon name="spark" />,
        keyboardShortcut: keyboardShortcutProp,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        onClick,
        ...restProps
    }: AiAssistantSwitchProps<IconElement, Label, Track>,
    forwardedRef: ForwardedRef<HTMLButtonElement>,
) {
    const shell = useAppShellContext();
    const labels = { ...defaultLabels, ...labelsProp };
    const checked = checkedProp ?? shell?.assistantOpen ?? false;
    const onChange = onChangeProp ?? shell?.onAssistantOpenChange;
    const iconOnly = iconOnlyProp ?? shell?.layout === "narrow";
    const keyboardShortcut = keyboardShortcutProp ?? (shell == null ? "mod+j" : shell.assistantKeyboardShortcut);
    const ownerState: AiAssistantSwitchOwnerState = { checked, iconOnly };
    const ariaKeyShortcuts = useAriaKeyShortcuts(keyboardShortcut);
    const ref = useMergedRef(shell?.assistantSwitchRef, forwardedRef);

    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const TrackSlot: ElementType = slots?.track ?? "span";

    const iconProps = resolveSlotProps<AiAssistantSwitchOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<AiAssistantSwitchOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const trackProps = resolveSlotProps<AiAssistantSwitchOwnerState, Track, "span">({
        ownProps: { className: styles.track, "aria-hidden": true },
        slotProps: slotProps?.track,
        ownerState,
    });

    return (
        <Tooltip content={labels.label} keyboardShortcut={keyboardShortcut}>
            <button
                aria-label={labels.label}
                aria-keyshortcuts={ariaKeyShortcuts}
                {...restProps}
                ref={ref}
                type="button"
                role="switch"
                aria-checked={checked}
                data-icononly={iconOnly ? "" : undefined}
                onClick={(event: MouseEvent<HTMLButtonElement>) => {
                    onClick?.(event);
                    if (!event.defaultPrevented) {
                        onChange?.(!checked);
                    }
                }}
                className={clsx(styles.root, className)}
            >
                <IconSlot {...iconProps}>{icon}</IconSlot>
                <LabelSlot {...labelProps}>{labels.label}</LabelSlot>
                <TrackSlot {...trackProps}>
                    <span className={styles.thumb} />
                </TrackSlot>
            </button>
        </Tooltip>
    );
});
