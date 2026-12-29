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
import { Checkbox, type CheckboxProps } from "../checkbox/Checkbox";
import styles from "./BlockListHeader.module.scss";

export interface BlockListHeaderLabels {
    /** The accessible name of the checkbox that selects all blocks. */
    selectAll: string;
    /** The number of blocks, shown while none is selected, e.g. "12 blocks". */
    count: (count: number) => string;
    /** The number of selected blocks, e.g. "3 selected". */
    selectedCount: (count: number) => string;
}

export const defaultBlockListHeaderLabels: BlockListHeaderLabels = {
    selectAll: "Select all blocks",
    count: (count) => `${count} ${count === 1 ? "block" : "blocks"}`,
    selectedCount: (count) => `${count} selected`,
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BlockListHeaderOwnerState = {
    /** Some blocks are selected. */
    selecting: boolean;
};

type BlockListHeaderCheckboxElement = ElementType<{
    checked: boolean;
    indeterminate?: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}>;

type BlockListHeaderCheckboxProps<CheckboxElement extends BlockListHeaderCheckboxElement> = Omit<
    ComponentPropsWithRef<CheckboxElement>,
    "checked" | "onChange"
> & {
    className?: string;
};

export interface BlockListHeaderSlots<
    CheckboxElement extends BlockListHeaderCheckboxElement = JSXElementConstructor<CheckboxProps>,
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
> {
    /**
     * Element for the `checkbox` slot.
     *
     * @defaultValue `Checkbox`
     */
    checkbox?: CheckboxElement;
    /**
     * Element for the `count` slot.
     *
     * @defaultValue `span`
     */
    count?: Count;
    /**
     * Element for the `actions` slot.
     *
     * @defaultValue `div`
     */
    actions?: Actions;
}

export interface BlockListHeaderSlotProps<
    CheckboxElement extends BlockListHeaderCheckboxElement = JSXElementConstructor<CheckboxProps>,
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
> {
    /** Props for the `checkbox` slot, which selects all blocks. */
    checkbox?:
        BlockListHeaderCheckboxProps<CheckboxElement> | ((ownerState: BlockListHeaderOwnerState) => BlockListHeaderCheckboxProps<CheckboxElement>);
    /** Props for the `count` slot, the number of blocks or of selected blocks. */
    count?: SlotPropsValue<BlockListHeaderOwnerState, Count>;
    /** Props for the `actions` slot. */
    actions?: SlotPropsValue<BlockListHeaderOwnerState, Actions>;
}

export interface BlockListHeaderProps<
    CheckboxElement extends BlockListHeaderCheckboxElement = JSXElementConstructor<CheckboxProps>,
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The number of blocks in the list. */
    count: number;
    /** The number of blocks selected with their checkboxes. */
    selectedCount: number;
    /** Called with `true` to select all blocks and with `false` to clear the selection. */
    onSelectAllChange: (selected: boolean) => void;
    /**
     * The bulk actions, e.g. `IconButton`s to show, hide, copy, paste, and delete the selected blocks. Disable the ones that need a
     * selection while nothing is selected.
     */
    actions?: ReactNode;
    /** Texts for translation; missing keys fall back to `defaultBlockListHeaderLabels`. */
    labels?: Partial<BlockListHeaderLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BlockListHeaderSlots<CheckboxElement, Count, Actions>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BlockListHeaderSlotProps<CheckboxElement, Count, Actions>;
}

/**
 * The row above a `BlockList` with a checkbox that selects all blocks, their number, and the actions on the selected blocks. Place it in
 * the list's `header`, and give each `Block` `checked` and `onCheckedChange`.
 */
export const BlockListHeader: <
    CheckboxElement extends BlockListHeaderCheckboxElement = JSXElementConstructor<CheckboxProps>,
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
>(
    props: BlockListHeaderProps<CheckboxElement, Count, Actions> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function BlockListHeader<
    CheckboxElement extends BlockListHeaderCheckboxElement = JSXElementConstructor<CheckboxProps>,
    Count extends ElementType = "span",
    Actions extends ElementType = "div",
>(
    {
        count,
        selectedCount,
        onSelectAllChange,
        actions,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: BlockListHeaderProps<CheckboxElement, Count, Actions>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultBlockListHeaderLabels, ...labelsProp };
    const ownerState: BlockListHeaderOwnerState = { selecting: selectedCount > 0 };
    const allSelected = count > 0 && selectedCount >= count;

    const CheckboxSlot: ElementType = slots?.checkbox ?? Checkbox;
    const CountSlot: ElementType = slots?.count ?? "span";
    const ActionsSlot: ElementType = slots?.actions ?? "div";

    const checkboxSlotProps = slotProps?.checkbox;
    const checkboxProps = typeof checkboxSlotProps === "function" ? checkboxSlotProps(ownerState) : checkboxSlotProps;
    const countProps = resolveSlotProps<BlockListHeaderOwnerState, Count, "span">({
        ownProps: { className: styles.count, role: "status" },
        slotProps: slotProps?.count,
        ownerState,
    });
    const actionsProps = resolveSlotProps<BlockListHeaderOwnerState, Actions, "div">({
        ownProps: { className: styles.actions },
        slotProps: slotProps?.actions,
        ownerState,
    });

    return (
        <div {...restProps} ref={ref} data-selecting={ownerState.selecting ? "" : undefined} className={clsx(styles.root, className)}>
            <CheckboxSlot
                {...checkboxProps}
                className={clsx(styles.checkbox, checkboxProps?.className)}
                checked={allSelected}
                indeterminate={ownerState.selecting && !allSelected}
                disabled={count === 0}
                onChange={() => onSelectAllChange(!allSelected)}
                aria-label={labels.selectAll}
            />
            <CountSlot {...countProps}>{ownerState.selecting ? labels.selectedCount(selectedCount) : labels.count(count)}</CountSlot>
            {actions != null && <ActionsSlot {...actionsProps}>{actions}</ActionsSlot>}
        </div>
    );
});
