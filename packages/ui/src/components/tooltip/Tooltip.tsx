import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    type JSXElementConstructor,
    type ReactElement,
    type ReactNode,
    type RefAttributes,
    useMemo,
} from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { FieldContextReset } from "../field/fieldContext";
import { KeyboardShortcut } from "../keyboardShortcut/KeyboardShortcut";
import styles from "./Tooltip.module.scss";

type TooltipPlacement = "top" | "bottom" | "left" | "right";
type TooltipPositionerElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseTooltip.Positioner>>;
type TooltipKeyboardShortcutElement = ElementType<{ shortcut?: string }>;

/**
 * What requested the tooltip to open or close, e.g. `"trigger-hover"`, `"trigger-focus"`, `"outside-press"`, or `"escape-key"`.
 */
export type TooltipOpenChangeReason = BaseTooltip.Root.ChangeEventReason;

const delayTokenName = "--dextinity-motion-tooltip-delay";
const fallbackDelay = 380;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TooltipOwnerState = {
    placement: TooltipPlacement;
    disabled: boolean;
};

export interface TooltipSlots<
    Positioner extends TooltipPositionerElement = typeof BaseTooltip.Positioner,
    KeyboardShortcutElement extends TooltipKeyboardShortcutElement = typeof KeyboardShortcut,
> {
    /**
     * Element for the `positioner` slot.
     *
     * @defaultValue base-ui `Tooltip.Positioner`
     */
    positioner?: Positioner;
    /**
     * Element for the `keyboardShortcut` slot.
     *
     * @defaultValue `KeyboardShortcut`
     */
    keyboardShortcut?: KeyboardShortcutElement;
}

export interface TooltipSlotProps<
    Positioner extends TooltipPositionerElement = typeof BaseTooltip.Positioner,
    KeyboardShortcutElement extends TooltipKeyboardShortcutElement = typeof KeyboardShortcut,
> {
    /** Props for the `positioner` slot, which places the tooltip next to its trigger. */
    positioner?: SlotPropsValue<TooltipOwnerState, Positioner>;
    /** Props for the `keyboardShortcut` slot. */
    keyboardShortcut?: SlotPropsValue<TooltipOwnerState, KeyboardShortcutElement>;
}

export interface TooltipProps<
    Positioner extends TooltipPositionerElement = typeof BaseTooltip.Positioner,
    KeyboardShortcutElement extends TooltipKeyboardShortcutElement = typeof KeyboardShortcut,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "content"> {
    /** The explanation, usually one short line. */
    content: ReactNode;
    /** The element that shows the tooltip on hover and keyboard focus. It must accept a ref and event handlers. */
    children: ReactElement;
    /**
     * A keyboard shortcut for the action, shown after the text, in the notation of `useKeyboardShortcut`, e.g. `"mod+s"`: `⌘S` on
     * Apple platforms and `Ctrl+S` elsewhere.
     */
    keyboardShortcut?: string;
    /**
     * The preferred side. The tooltip flips to the opposite side when there isn't enough room.
     *
     * @defaultValue `"bottom"`
     */
    placement?: TooltipPlacement;
    /**
     * Milliseconds to wait on hover before the tooltip opens. Without a value, the theme's `--dextinity-motion-tooltip-delay` applies.
     */
    delay?: number;
    /** Whether the tooltip is open. Without it, hover and focus open and close the tooltip. */
    open?: boolean;
    /** Called when hover, focus, a press outside, or Escape requests to open or close the tooltip, with what requested it. */
    onOpenChange?: (open: boolean, details: { reason: TooltipOpenChangeReason }) => void;
    /**
     * Closes the tooltip when the trigger is clicked. Turn it off for a trigger whose click shows the tooltip, e.g. an info button.
     *
     * @defaultValue `true`
     */
    closeOnClick?: boolean;
    /**
     * Keeps the tooltip from opening.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TooltipSlots<Positioner, KeyboardShortcutElement>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TooltipSlotProps<Positioner, KeyboardShortcutElement>;
}

/**
 * Reads the theme's hover delay for tooltips (`--dextinity-motion-tooltip-delay`) at an element, in milliseconds.
 */
export function readTooltipDelay(element: Element | null) {
    if (element == null) {
        return fallbackDelay;
    }
    const value = getComputedStyle(element).getPropertyValue(delayTokenName).trim();
    const amount = Number.parseFloat(value);
    if (Number.isNaN(amount)) {
        return fallbackDelay;
    }
    return value.endsWith("ms") ? amount : value.endsWith("s") ? amount * 1000 : amount;
}

/**
 * A short explanation of an element, shown on hover and keyboard focus. Every icon-only control has one.
 *
 * The tooltip is a visual aid: the trigger needs its own accessible name, e.g. an `aria-label` with the same text.
 */
export const Tooltip: <
    Positioner extends TooltipPositionerElement = typeof BaseTooltip.Positioner,
    KeyboardShortcutElement extends TooltipKeyboardShortcutElement = typeof KeyboardShortcut,
>(
    props: TooltipProps<Positioner, KeyboardShortcutElement> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Tooltip<
    Positioner extends TooltipPositionerElement = typeof BaseTooltip.Positioner,
    KeyboardShortcutElement extends TooltipKeyboardShortcutElement = typeof KeyboardShortcut,
>(
    {
        content,
        children,
        keyboardShortcut,
        placement = "bottom",
        delay,
        open,
        onOpenChange,
        closeOnClick = true,
        disabled = false,
        className,
        slots,
        slotProps,
        ...restProps
    }: TooltipProps<Positioner, KeyboardShortcutElement>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: TooltipOwnerState = { placement, disabled };
    const { anchor, anchorRef, container } = useThemePortalContainer<HTMLElement>();
    const themeDelay = useMemo(() => readTooltipDelay(anchor), [anchor]);

    const PositionerSlot: ElementType = slots?.positioner ?? BaseTooltip.Positioner;
    const KeyboardShortcutSlot: ElementType = slots?.keyboardShortcut ?? KeyboardShortcut;

    const positionerProps = resolveSlotProps<TooltipOwnerState, Positioner, typeof BaseTooltip.Positioner>({
        ownProps: { side: ownerState.placement, sideOffset: 6, collisionPadding: popupCollisionPadding, className: styles.positioner },
        slotProps: slotProps?.positioner,
        ownerState,
    });
    const keyboardShortcutProps = resolveSlotProps<TooltipOwnerState, KeyboardShortcutElement, typeof KeyboardShortcut>({
        ownProps: { className: styles.keyboardShortcut, shortcut: keyboardShortcut },
        slotProps: slotProps?.keyboardShortcut,
        ownerState,
    });

    return (
        <BaseTooltip.Root
            disabled={ownerState.disabled}
            open={open}
            onOpenChange={onOpenChange == null ? undefined : (nextOpen, eventDetails) => onOpenChange(nextOpen, { reason: eventDetails.reason })}
        >
            <BaseTooltip.Trigger ref={anchorRef} render={children} delay={delay ?? themeDelay} closeOnClick={closeOnClick} />
            <BaseTooltip.Portal container={container}>
                <FieldContextReset>
                    <PositionerSlot {...positionerProps}>
                        <BaseTooltip.Popup
                            role="tooltip"
                            {...restProps}
                            ref={ref}
                            data-placement={ownerState.placement}
                            className={clsx(styles.root, className)}
                        >
                            {content}
                            {keyboardShortcut != null && <KeyboardShortcutSlot {...keyboardShortcutProps} />}
                        </BaseTooltip.Popup>
                    </PositionerSlot>
                </FieldContextReset>
            </BaseTooltip.Portal>
        </BaseTooltip.Root>
    );
});
