import { Menu as BaseMenu } from "@base-ui/react/menu";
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
import styles from "./MenuGroup.module.scss";

type MenuGroupLabelElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseMenu.GroupLabel>>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type MenuGroupOwnerState = Record<string, never>;

export interface MenuGroupSlots<Label extends MenuGroupLabelElement = typeof BaseMenu.GroupLabel> {
    /**
     * Element for the `label` slot.
     *
     * @defaultValue base-ui `Menu.GroupLabel`
     */
    label?: Label;
}

export interface MenuGroupSlotProps<Label extends MenuGroupLabelElement = typeof BaseMenu.GroupLabel> {
    /** Props for the `label` slot. */
    label?: SlotPropsValue<MenuGroupOwnerState, Label>;
}

export interface MenuGroupProps<Label extends MenuGroupLabelElement = typeof BaseMenu.GroupLabel> extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "className" | "children"
> {
    /** What the items act on or choose, e.g. "3 items" or "Theme". */
    label: string;
    /** The items of the group. */
    children: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: MenuGroupSlots<Label>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: MenuGroupSlotProps<Label>;
}

/**
 * Items of a `Menu` under a heading. Menus with more than ten items use groups.
 */
export const MenuGroup: <Label extends MenuGroupLabelElement = typeof BaseMenu.GroupLabel>(
    props: MenuGroupProps<Label> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function MenuGroup<Label extends MenuGroupLabelElement = typeof BaseMenu.GroupLabel>(
    { label, children, className, slots, slotProps, ...restProps }: MenuGroupProps<Label>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: MenuGroupOwnerState = {};
    const LabelSlot: ElementType = slots?.label ?? BaseMenu.GroupLabel;

    const labelProps = resolveSlotProps<MenuGroupOwnerState, Label, typeof BaseMenu.GroupLabel>({
        ownProps: { className: styles.label, children: label },
        slotProps: slotProps?.label,
        ownerState,
    });

    return (
        <BaseMenu.Group {...restProps} ref={ref} className={clsx(styles.root, className)}>
            <LabelSlot {...labelProps} />
            {children}
        </BaseMenu.Group>
    );
});
