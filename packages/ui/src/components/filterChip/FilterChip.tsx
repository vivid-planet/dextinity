import { Toggle } from "@base-ui/react/toggle";
import { clsx } from "clsx";
import {
    type ComponentPropsWithoutRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
} from "react";

import { hasRenderableContent } from "../../utils/hasRenderableContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./FilterChip.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FilterChipOwnerState = {
    selected: boolean;
    disabled: boolean;
    hasMenu: boolean;
};

export interface FilterChipSlots<
    StartAdornment extends ElementType = "span",
    Label extends ElementType = "span",
    EndAdornment extends ElementType = "span",
    Count extends ElementType = "span",
    MenuIcon extends ElementType = "span",
> {
    /**
     * Element for the `startAdornment` slot.
     *
     * @defaultValue `span`
     */
    startAdornment?: StartAdornment;
    /**
     * Element for the `label` slot.
     *
     * @defaultValue `span`
     */
    label?: Label;
    /**
     * Element for the `endAdornment` slot.
     *
     * @defaultValue `span`
     */
    endAdornment?: EndAdornment;
    /**
     * Element for the `count` slot.
     *
     * @defaultValue `span`
     */
    count?: Count;
    /**
     * Element for the `menuIcon` slot.
     *
     * @defaultValue `span`
     */
    menuIcon?: MenuIcon;
}

export interface FilterChipSlotProps<
    StartAdornment extends ElementType = "span",
    Label extends ElementType = "span",
    EndAdornment extends ElementType = "span",
    Count extends ElementType = "span",
    MenuIcon extends ElementType = "span",
> {
    /** Props for the `startAdornment` slot, the wrapper around `startAdornment`. */
    startAdornment?: SlotPropsValue<FilterChipOwnerState, StartAdornment>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<FilterChipOwnerState, Label>;
    /** Props for the `endAdornment` slot, the wrapper around `endAdornment`. */
    endAdornment?: SlotPropsValue<FilterChipOwnerState, EndAdornment>;
    /** Props for the `count` slot. */
    count?: SlotPropsValue<FilterChipOwnerState, Count>;
    /** Props for the `menuIcon` slot. */
    menuIcon?: SlotPropsValue<FilterChipOwnerState, MenuIcon>;
}

export interface FilterChipProps<
    StartAdornment extends ElementType = "span",
    Label extends ElementType = "span",
    EndAdornment extends ElementType = "span",
    Count extends ElementType = "span",
    MenuIcon extends ElementType = "span",
> extends Omit<
    ComponentPropsWithoutRef<typeof Toggle>,
    "className" | "children" | "onClick" | "pressed" | "defaultPressed" | "onPressedChange" | "value"
> {
    /** Whether the filter is active. */
    selected: boolean;
    /** Called when the chip is clicked, to toggle the filter or open its menu. */
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
    /** The number of matching items, shown after the label. */
    count?: number;
    /**
     * Content before the label, such as a status dot, an icon, or an avatar. It is part of the chip's accessible name, so hide purely
     * decorative content from assistive technology, e.g. `<StatusIndicator status="published" decorative />`. It renders inside the
     * chip's button, so it must not be interactive: no buttons, links, or other focusable content.
     */
    startAdornment?: ReactNode;
    /**
     * Content after the label, before the count and the chevron. Part of the chip's accessible name and must not be interactive, like
     * `startAdornment`.
     */
    endAdornment?: ReactNode;
    /**
     * Shows a chevron after the label: the chip opens a menu to pick the filter's value. Render the chip as the menu's trigger.
     *
     * @defaultValue `false`
     */
    hasMenu?: boolean;
    /**
     * Prevents interaction with the chip.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /** The label, one line. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: FilterChipSlots<StartAdornment, Label, EndAdornment, Count, MenuIcon>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FilterChipSlotProps<StartAdornment, Label, EndAdornment, Count, MenuIcon>;
}

/**
 * A quick filter above a list, with the number of matching items. Toggles the filter, or opens a menu to pick its value.
 */
export const FilterChip: <
    StartAdornment extends ElementType = "span",
    Label extends ElementType = "span",
    EndAdornment extends ElementType = "span",
    Count extends ElementType = "span",
    MenuIcon extends ElementType = "span",
>(
    props: FilterChipProps<StartAdornment, Label, EndAdornment, Count, MenuIcon> & RefAttributes<HTMLButtonElement>,
) => ReactNode = forwardRef(function FilterChip<
    StartAdornment extends ElementType = "span",
    Label extends ElementType = "span",
    EndAdornment extends ElementType = "span",
    Count extends ElementType = "span",
    MenuIcon extends ElementType = "span",
>(
    {
        children,
        selected,
        onClick,
        count,
        startAdornment,
        endAdornment,
        hasMenu = false,
        disabled = false,
        className,
        slots,
        slotProps,
        ...restProps
    }: FilterChipProps<StartAdornment, Label, EndAdornment, Count, MenuIcon>,
    ref: ForwardedRef<HTMLButtonElement>,
) {
    const ownerState: FilterChipOwnerState = { selected, disabled, hasMenu };

    const StartAdornmentSlot: ElementType = slots?.startAdornment ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const EndAdornmentSlot: ElementType = slots?.endAdornment ?? "span";
    const CountSlot: ElementType = slots?.count ?? "span";
    const MenuIconSlot: ElementType = slots?.menuIcon ?? "span";

    const startAdornmentProps = resolveSlotProps<FilterChipOwnerState, StartAdornment, "span">({
        ownProps: { className: styles.startAdornment },
        slotProps: slotProps?.startAdornment,
        ownerState,
    });
    const endAdornmentProps = resolveSlotProps<FilterChipOwnerState, EndAdornment, "span">({
        ownProps: { className: styles.endAdornment },
        slotProps: slotProps?.endAdornment,
        ownerState,
    });
    const labelProps = resolveSlotProps<FilterChipOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const countProps = resolveSlotProps<FilterChipOwnerState, Count, "span">({
        ownProps: { className: styles.count },
        slotProps: slotProps?.count,
        ownerState,
    });
    const menuIconProps = resolveSlotProps<FilterChipOwnerState, MenuIcon, "span">({
        ownProps: { className: styles.menuIcon, "aria-hidden": true },
        slotProps: slotProps?.menuIcon,
        ownerState,
    });

    return (
        <Toggle
            {...restProps}
            ref={ref}
            pressed={ownerState.selected}
            disabled={ownerState.disabled}
            onClick={onClick}
            data-selected={ownerState.selected ? "" : undefined}
            data-hasmenu={ownerState.hasMenu ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            {hasRenderableContent(startAdornment) && <StartAdornmentSlot {...startAdornmentProps}>{startAdornment}</StartAdornmentSlot>}
            <LabelSlot {...labelProps}>{children}</LabelSlot>
            {hasRenderableContent(endAdornment) && <EndAdornmentSlot {...endAdornmentProps}>{endAdornment}</EndAdornmentSlot>}
            {count != null && <CountSlot {...countProps}>{count}</CountSlot>}
            {ownerState.hasMenu && (
                <MenuIconSlot {...menuIconProps}>
                    <Icon name="chevron-down" />
                </MenuIconSlot>
            )}
        </Toggle>
    );
});
