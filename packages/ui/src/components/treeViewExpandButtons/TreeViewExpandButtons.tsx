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

import { Icon } from "../icon/Icon";
import { IconButton, type IconButtonProps } from "../iconButton/IconButton";
import styles from "./TreeViewExpandButtons.module.scss";

type TreeViewExpandButtonsButtonElement = ElementType<Pick<IconButtonProps, "variant" | "color" | "disabled" | "aria-label">>;

export type TreeViewExpandButtonsOwnerState = {
    /** Whether "Expand all" is enabled. */
    expandable: boolean;
    /** Whether "Collapse all" is enabled. */
    collapsible: boolean;
};

export interface TreeViewExpandButtonsLabels {
    /** The accessible name and tooltip of the button that expands every node. */
    expandAll: string;
    /** The accessible name and tooltip of the button that collapses every node. */
    collapseAll: string;
}

const defaultLabels: TreeViewExpandButtonsLabels = {
    expandAll: "Expand all",
    collapseAll: "Collapse all",
};

export interface TreeViewExpandButtonsSlots<
    ExpandAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
    CollapseAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
> {
    /**
     * Element for the `expandAllButton` slot.
     *
     * @defaultValue `IconButton`
     */
    expandAllButton?: ExpandAllButton;
    /**
     * Element for the `collapseAllButton` slot.
     *
     * @defaultValue `IconButton`
     */
    collapseAllButton?: CollapseAllButton;
}

export interface TreeViewExpandButtonsSlotProps<
    ExpandAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
    CollapseAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
> {
    /** Props for the `expandAllButton` slot, an `IconButton`. */
    expandAllButton?: Partial<Omit<ComponentPropsWithRef<ExpandAllButton>, "children" | "aria-label" | "onClick" | "className">> & {
        className?: string;
    };
    /** Props for the `collapseAllButton` slot, an `IconButton`. */
    collapseAllButton?: Partial<Omit<ComponentPropsWithRef<CollapseAllButton>, "children" | "aria-label" | "onClick" | "className">> & {
        className?: string;
    };
}

export interface TreeViewExpandButtonsProps<
    ExpandAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
    CollapseAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** Called when "Expand all" is clicked; usually sets the expanded ids to `getExpandableTreeNodeIds(nodes)`. */
    onExpandAll: () => void;
    /** Called when "Collapse all" is clicked; usually sets the expanded ids to `[]`. */
    onCollapseAll: () => void;
    /**
     * Disables "Expand all", e.g. while every node is expanded.
     *
     * @defaultValue `false`
     */
    expandAllDisabled?: boolean;
    /**
     * Disables "Collapse all", e.g. while every node is collapsed.
     *
     * @defaultValue `false`
     */
    collapseAllDisabled?: boolean;
    /** Texts for translation; English defaults. */
    labels?: Partial<TreeViewExpandButtonsLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TreeViewExpandButtonsSlots<ExpandAllButton, CollapseAllButton>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TreeViewExpandButtonsSlotProps<ExpandAllButton, CollapseAllButton>;
}

/**
 * The "Expand all" and "Collapse all" buttons of a `TreeView`, e.g. at the end of the toolbar above the page tree.
 */
export const TreeViewExpandButtons: <
    ExpandAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
    CollapseAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
>(
    props: TreeViewExpandButtonsProps<ExpandAllButton, CollapseAllButton> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function TreeViewExpandButtons<
    ExpandAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
    CollapseAllButton extends TreeViewExpandButtonsButtonElement = JSXElementConstructor<IconButtonProps>,
>(
    {
        onExpandAll,
        onCollapseAll,
        expandAllDisabled = false,
        collapseAllDisabled = false,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: TreeViewExpandButtonsProps<ExpandAllButton, CollapseAllButton>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ExpandAllButtonSlot: ElementType = slots?.expandAllButton ?? IconButton;
    const CollapseAllButtonSlot: ElementType = slots?.collapseAllButton ?? IconButton;
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: TreeViewExpandButtonsOwnerState = { expandable: !expandAllDisabled, collapsible: !collapseAllDisabled };

    return (
        <div
            {...restProps}
            ref={ref}
            data-expandable={ownerState.expandable ? "" : undefined}
            data-collapsible={ownerState.collapsible ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <ExpandAllButtonSlot
                variant="text"
                color="secondary"
                disabled={expandAllDisabled}
                {...slotProps?.expandAllButton}
                className={clsx(styles.expandAllButton, slotProps?.expandAllButton?.className)}
                aria-label={labels.expandAll}
                onClick={onExpandAll}
            >
                <Icon name="expand" />
            </ExpandAllButtonSlot>
            <CollapseAllButtonSlot
                variant="text"
                color="secondary"
                disabled={collapseAllDisabled}
                {...slotProps?.collapseAllButton}
                className={clsx(styles.collapseAllButton, slotProps?.collapseAllButton?.className)}
                aria-label={labels.collapseAll}
                onClick={onCollapseAll}
            >
                <Icon name="collapse" />
            </CollapseAllButtonSlot>
        </div>
    );
});
