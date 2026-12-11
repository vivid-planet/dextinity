import { clsx } from "clsx";
import {
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
    type ThHTMLAttributes,
    useId,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Tooltip, type TooltipProps } from "../tooltip/Tooltip";
import styles from "./TableHeaderCell.module.scss";

type TableHeaderCellSortButtonElement = ElementType<{ type?: "button" }>;
type TableHeaderCellSortIconElement = ElementType<{ name: "arrow-up" | "arrow-down" }>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableHeaderCellOwnerState = {
    align: "start" | "center" | "end";
    /** The column can be sorted: the title is a button. */
    sortable: boolean;
    /** The order the column's rows are sorted in. */
    sort: "ascending" | "descending" | "none";
    /** The position of the column among several sorted columns, from 1. */
    sortPosition: number | undefined;
};

export interface TableHeaderCellSlots<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
    SortPosition extends ElementType = "span",
> {
    /**
     * Element for the `sortButton` slot.
     *
     * @defaultValue `button`
     */
    sortButton?: SortButton;
    /**
     * Element for the `sortIcon` slot.
     *
     * @defaultValue `Icon`
     */
    sortIcon?: SortIcon;
    /**
     * Element for the `sortPosition` slot.
     *
     * @defaultValue `span`
     */
    sortPosition?: SortPosition;
}

export interface TableHeaderCellSlotProps<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
    SortPosition extends ElementType = "span",
> {
    /** Props for the `sortButton` slot, the button that holds the title of a sortable column. */
    sortButton?: SlotPropsValue<TableHeaderCellOwnerState, SortButton>;
    /** Props for the `sortIcon` slot, e.g. another icon `name`. */
    sortIcon?: SlotPropsValue<TableHeaderCellOwnerState, SortIcon>;
    /** Props for the `sortPosition` slot, the number after the arrow while several columns are sorted. */
    sortPosition?: SlotPropsValue<TableHeaderCellOwnerState, SortPosition>;
}

export interface TableHeaderCellLabels {
    /** The description of the title of a column among several sorted columns, read by screen readers when the title has focus. */
    sortPosition: (position: number, sort: "ascending" | "descending") => string;
}

const defaultLabels: TableHeaderCellLabels = {
    sortPosition: (position, sort) => `Sort level ${position}, ${sort}`,
};

export interface TableHeaderCellProps<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
    SortPosition extends ElementType = "span",
> extends Omit<ThHTMLAttributes<HTMLTableCellElement>, "align" | "className" | "children"> {
    /**
     * Horizontal alignment of the content, e.g. `end` for numbers.
     *
     * @defaultValue `"start"`
     */
    align?: "start" | "center" | "end";
    /**
     * The order the column's rows are sorted in, shown as an arrow next to the title. Only used with `onSort`.
     *
     * @defaultValue `"none"`
     */
    sort?: "ascending" | "descending" | "none";
    /** The position of the column among several sorted columns, from 1. Screen readers get it from `labels.sortPosition`. */
    sortPosition?: number;
    /**
     * Called when the title is clicked, to change the order. Makes the column sortable. `addToSort` is `true` while Shift, Ctrl, or ⌘ is
     * held, to sort by the column after the columns that are sorted already.
     */
    onSort?: (details: { addToSort: boolean }) => void;
    /** A tooltip of the title of a sortable column, e.g. how to sort by the column after the sorted ones. */
    sortTooltip?: Omit<TooltipProps, "children">;
    /** The column's title. */
    children: ReactNode;
    /** The built-in texts. */
    labels?: Partial<TableHeaderCellLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TableHeaderCellSlots<SortButton, SortIcon, SortPosition>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableHeaderCellSlotProps<SortButton, SortIcon, SortPosition>;
}

function addsToSort(event: MouseEvent | KeyboardEvent) {
    return event.shiftKey || event.ctrlKey || event.metaKey;
}

/**
 * The title of a column, in the header row.
 */
export const TableHeaderCell: <
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
    SortPosition extends ElementType = "span",
>(
    props: TableHeaderCellProps<SortButton, SortIcon, SortPosition> & RefAttributes<HTMLTableCellElement>,
) => ReactNode = forwardRef(function TableHeaderCell<
    SortButton extends TableHeaderCellSortButtonElement = "button",
    SortIcon extends TableHeaderCellSortIconElement = typeof Icon,
    SortPosition extends ElementType = "span",
>(
    {
        align = "start",
        sort = "none",
        sortPosition,
        onSort,
        sortTooltip,
        children,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: TableHeaderCellProps<SortButton, SortIcon, SortPosition>,
    ref: ForwardedRef<HTMLTableCellElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const sortable = onSort != null;
    const ownerState: TableHeaderCellOwnerState = {
        align,
        sortable,
        sort: sortable ? sort : "none",
        sortPosition: sortable && sort !== "none" ? sortPosition : undefined,
    };
    const ariaSort = ownerState.sort !== "none" && (ownerState.sortPosition ?? 1) === 1 ? ownerState.sort : undefined;
    const sortDescriptionId = useId();
    const sortDescription =
        ownerState.sortPosition != null && ownerState.sort !== "none" ? labels.sortPosition(ownerState.sortPosition, ownerState.sort) : undefined;

    const SortButtonSlot: ElementType = slots?.sortButton ?? "button";
    const SortIconSlot: ElementType = slots?.sortIcon ?? Icon;
    const SortPositionSlot: ElementType = slots?.sortPosition ?? "span";

    const sortButtonProps = resolveSlotProps<TableHeaderCellOwnerState, SortButton, "button">({
        ownProps: {
            type: "button",
            className: styles.sortButton,
            "aria-describedby": sortDescription != null ? sortDescriptionId : undefined,
            onClick: (event) => onSort?.({ addToSort: addsToSort(event) }),
            // Chrome fires no click for Ctrl+Enter or ⌘+Enter on a button, so the keys with a modifier are handled here
            onKeyDown: (event) => {
                if ((event.key === "Enter" || event.key === " ") && addsToSort(event)) {
                    event.preventDefault();
                    onSort?.({ addToSort: true });
                }
            },
        },
        slotProps: slotProps?.sortButton,
        ownerState,
    });
    const sortIconProps = resolveSlotProps<TableHeaderCellOwnerState, SortIcon, typeof Icon>({
        ownProps: { name: ownerState.sort === "descending" ? "arrow-down" : "arrow-up", className: styles.sortIcon },
        slotProps: slotProps?.sortIcon,
        ownerState,
    });
    const sortPositionProps = resolveSlotProps<TableHeaderCellOwnerState, SortPosition, "span">({
        ownProps: { "aria-hidden": true, className: styles.sortPosition },
        slotProps: slotProps?.sortPosition,
        ownerState,
    });

    function renderSortButton() {
        return (
            <SortButtonSlot {...sortButtonProps}>
                {children}
                <SortIconSlot {...sortIconProps} />
                {sortDescription != null && (
                    <>
                        <SortPositionSlot {...sortPositionProps}>{ownerState.sortPosition}</SortPositionSlot>
                        {/* Hidden, so that the description stays out of the column's name, which screen readers read in each of its cells */}
                        <span id={sortDescriptionId} hidden>
                            {sortDescription}
                        </span>
                    </>
                )}
            </SortButtonSlot>
        );
    }

    return (
        <th
            scope="col"
            aria-sort={ariaSort}
            {...restProps}
            ref={ref}
            data-align={ownerState.align}
            data-sortable={ownerState.sortable ? "" : undefined}
            data-sort={ownerState.sort}
            className={clsx(styles.root, className)}
        >
            {ownerState.sortable ? (
                // The tooltip stays mounted while it is off, so the button keeps focus when its column joins the sort
                <Tooltip content={null} disabled={sortTooltip == null} {...sortTooltip}>
                    {renderSortButton()}
                </Tooltip>
            ) : (
                children
            )}
        </th>
    );
});
