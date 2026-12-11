import { Menu as BaseMenu } from "@base-ui/react/menu";
import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type ReactNode,
    type RefAttributes,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./MenuCheckboxItem.module.scss";

type MenuCheckboxItemIndicatorElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseMenu.CheckboxItemIndicator>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type MenuCheckboxItemOwnerState = {
    checked: boolean;
    disabled: boolean;
};

export interface MenuCheckboxItemSlots<
    IconElement extends ElementType,
    Label extends ElementType = "span",
    Indicator extends MenuCheckboxItemIndicatorElement = typeof BaseMenu.CheckboxItemIndicator,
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
     * Element for the `indicator` slot.
     *
     * @defaultValue base-ui `Menu.CheckboxItemIndicator`
     */
    indicator?: Indicator;
}

export interface MenuCheckboxItemSlotProps<
    IconElement extends ElementType,
    Label extends ElementType = "span",
    Indicator extends MenuCheckboxItemIndicatorElement = typeof BaseMenu.CheckboxItemIndicator,
> {
    /** Props for the `icon` slot. */
    icon?: SlotPropsValue<MenuCheckboxItemOwnerState, IconElement>;
    /** Props for the `label` slot. */
    label?: SlotPropsValue<MenuCheckboxItemOwnerState, Label>;
    /** Props for the `indicator` slot, the check mark while checked. */
    indicator?: SlotPropsValue<MenuCheckboxItemOwnerState, Indicator>;
}

export interface MenuCheckboxItemProps<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Indicator extends MenuCheckboxItemIndicatorElement = typeof BaseMenu.CheckboxItemIndicator,
> extends Omit<
    BaseMenu.CheckboxItem.Props,
    "className" | "children" | "label" | "render" | "checked" | "defaultChecked" | "onCheckedChange" | "onChange"
> {
    /** The option's name, e.g. "Location". */
    label: string;
    /** Whether the option is on. */
    checked: boolean;
    /** Called with the new state when the item is picked. */
    onChange: (checked: boolean) => void;
    /** An icon before the label. */
    icon?: ReactNode;
    /**
     * Keeps the option from being changed; keyboard navigation still reaches it.
     *
     * @defaultValue `false`
     */
    disabled?: boolean;
    /**
     * Closes the menu when the item is picked. Keep it open to switch several options in a row.
     *
     * @defaultValue `false`
     */
    closeOnClick?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: MenuCheckboxItemSlots<IconElement, Label, Indicator>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: MenuCheckboxItemSlotProps<IconElement, Label, Indicator>;
}

/**
 * An option in a `Menu` that is switched on and off, e.g. a column in a "Columns" menu. The checked option shows a check mark.
 */
export const MenuCheckboxItem: <
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Indicator extends MenuCheckboxItemIndicatorElement = typeof BaseMenu.CheckboxItemIndicator,
>(
    props: MenuCheckboxItemProps<IconElement, Label, Indicator> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function MenuCheckboxItem<
    IconElement extends ElementType = "span",
    Label extends ElementType = "span",
    Indicator extends MenuCheckboxItemIndicatorElement = typeof BaseMenu.CheckboxItemIndicator,
>(
    {
        label,
        checked,
        onChange,
        icon,
        disabled = false,
        closeOnClick = false,
        className,
        slots,
        slotProps,
        ...restProps
    }: MenuCheckboxItemProps<IconElement, Label, Indicator>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: MenuCheckboxItemOwnerState = { checked, disabled };
    const IconSlot: ElementType = slots?.icon ?? "span";
    const LabelSlot: ElementType = slots?.label ?? "span";
    const IndicatorSlot: ElementType = slots?.indicator ?? BaseMenu.CheckboxItemIndicator;

    const iconProps = resolveSlotProps<MenuCheckboxItemOwnerState, IconElement, "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const labelProps = resolveSlotProps<MenuCheckboxItemOwnerState, Label, "span">({
        ownProps: { className: styles.label },
        slotProps: slotProps?.label,
        ownerState,
    });
    const indicatorProps = resolveSlotProps<MenuCheckboxItemOwnerState, Indicator, typeof BaseMenu.CheckboxItemIndicator>({
        ownProps: { className: styles.indicator, keepMounted: true, children: <Icon name="check" /> },
        slotProps: slotProps?.indicator,
        ownerState,
    });

    return (
        <BaseMenu.CheckboxItem
            {...restProps}
            ref={ref}
            label={label}
            checked={checked}
            onCheckedChange={(nextChecked) => onChange(nextChecked)}
            disabled={ownerState.disabled}
            closeOnClick={closeOnClick}
            className={clsx(styles.root, className)}
        >
            {icon != null && <IconSlot {...iconProps}>{icon}</IconSlot>}
            <LabelSlot {...labelProps}>{label}</LabelSlot>
            <IndicatorSlot {...indicatorProps} />
        </BaseMenu.CheckboxItem>
    );
});
