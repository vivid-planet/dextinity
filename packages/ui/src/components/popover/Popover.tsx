import { Popover as BasePopover } from "@base-ui/react/popover";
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
    type RefObject,
} from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { FieldContextReset } from "../field/fieldContext";
import { TopBarContextReset, useTopBarPopupPositioning } from "../topBar/topBarPopupPositioning";
import styles from "./Popover.module.scss";

export type PopoverPlacement = "bottom-start" | "bottom-end" | "top-start" | "top-end";
type PositionerElement = JSXElementConstructor<ComponentPropsWithRef<typeof BasePopover.Positioner>>;
type TitleElement = JSXElementConstructor<ComponentPropsWithRef<typeof BasePopover.Title>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type PopoverOwnerState = {
    placement: PopoverPlacement;
};

export interface PopoverSlots<Positioner extends PositionerElement, Title extends TitleElement> {
    /**
     * Element for the `positioner` slot.
     *
     * @defaultValue base-ui `Popover.Positioner`
     */
    positioner?: Positioner;
    /**
     * Element for the `title` slot.
     *
     * @defaultValue base-ui `Popover.Title`
     */
    title?: Title;
}

export interface PopoverSlotProps<
    Positioner extends PositionerElement = typeof BasePopover.Positioner,
    Title extends TitleElement = typeof BasePopover.Title,
> {
    /** Props for the `positioner` slot, which places the popover next to its trigger. */
    positioner?: SlotPropsValue<PopoverOwnerState, Positioner>;
    /** Props for the `title` slot. */
    title?: SlotPropsValue<PopoverOwnerState, Title>;
}

export interface PopoverProps<
    Positioner extends PositionerElement = typeof BasePopover.Positioner,
    Title extends TitleElement = typeof BasePopover.Title,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** The element that opens the popover on click. It must accept a ref and event handlers. */
    trigger: ReactElement;
    /** Whether the popover is open. */
    open: boolean;
    /** Called when the trigger, Escape, or a click outside requests to open or close the popover. */
    onOpenChange: (open: boolean) => void;
    /** A short heading above the content, which also names the popover. Without it, set `aria-label`. */
    title?: string;
    /** Names the popover when it has no `title`. */
    "aria-label"?: string;
    /**
     * The preferred position next to the trigger. The popover flips when there isn't enough room.
     *
     * @defaultValue `"bottom-start"`
     */
    placement?: PopoverPlacement;
    /** The element focused when the popover opens. Without it, the first focusable element gets focus. */
    initialFocus?: RefObject<HTMLElement | null>;
    /** The content, e.g. a slider or a few settings. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: PopoverSlots<Positioner, Title>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: PopoverSlotProps<Positioner, Title>;
}

/**
 * A small panel at its trigger for a few related controls, e.g. simulating the time of day. It closes on Escape and on a
 * click outside; the page stays usable.
 */
export const Popover: <Positioner extends PositionerElement = typeof BasePopover.Positioner, Title extends TitleElement = typeof BasePopover.Title>(
    props: PopoverProps<Positioner, Title> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function Popover<
    Positioner extends PositionerElement = typeof BasePopover.Positioner,
    Title extends TitleElement = typeof BasePopover.Title,
>(
    {
        trigger,
        children,
        open,
        onOpenChange,
        title,
        placement = "bottom-start",
        initialFocus,
        className,
        slots,
        slotProps,
        ...restProps
    }: PopoverProps<Positioner, Title>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: PopoverOwnerState = { placement };
    const { anchor, anchorRef, container } = useThemePortalContainer<HTMLElement>();
    const [side, align] = ownerState.placement.split("-") as ["bottom" | "top", "start" | "end"];
    const topBarPositioning = useTopBarPopupPositioning(anchor, side);

    const PositionerSlot: ElementType = slots?.positioner ?? BasePopover.Positioner;
    const TitleSlot: ElementType = slots?.title ?? BasePopover.Title;

    const positionerProps = resolveSlotProps<PopoverOwnerState, Positioner, typeof BasePopover.Positioner>({
        ownProps: { side, align, sideOffset: 8, collisionPadding: popupCollisionPadding, ...topBarPositioning, className: styles.positioner },
        slotProps: slotProps?.positioner,
        ownerState,
    });
    const titleProps = resolveSlotProps<PopoverOwnerState, Title, typeof BasePopover.Title>({
        ownProps: { className: styles.title, children: title },
        slotProps: slotProps?.title,
        ownerState,
    });

    return (
        <BasePopover.Root open={open} onOpenChange={(nextOpen) => onOpenChange(nextOpen)}>
            <BasePopover.Trigger ref={anchorRef} render={trigger} />
            <BasePopover.Portal container={container}>
                <FieldContextReset>
                    <TopBarContextReset>
                        <PositionerSlot {...positionerProps}>
                            <BasePopover.Popup
                                {...restProps}
                                ref={ref}
                                initialFocus={initialFocus}
                                data-placement={ownerState.placement}
                                className={clsx(styles.root, className)}
                            >
                                {title != null && <TitleSlot {...titleProps} />}
                                {children}
                            </BasePopover.Popup>
                        </PositionerSlot>
                    </TopBarContextReset>
                </FieldContextReset>
            </BasePopover.Portal>
        </BasePopover.Root>
    );
});
