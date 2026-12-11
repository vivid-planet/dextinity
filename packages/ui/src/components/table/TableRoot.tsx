import { clsx } from "clsx";
import {
    type ComponentPropsWithRef,
    type CSSProperties,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type JSXElementConstructor,
    type MouseEvent,
    type ReactNode,
    type RefAttributes,
    type TableHTMLAttributes,
    useEffect,
    useId,
    useImperativeHandle,
    useRef,
} from "react";

import { hasRenderableContent } from "../../utils/hasRenderableContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import styles from "./TableRoot.module.scss";
import { useOverflowing } from "./useOverflowing";
import { useStickyHeader } from "./useStickyHeader";

type TableRootDivElement = "div" | JSXElementConstructor<ComponentPropsWithRef<"div">>;
type TableRootTableElement = "table" | JSXElementConstructor<ComponentPropsWithRef<"table">>;
type TableRootSkipLinkElement = ElementType<{ href?: string; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void }>;
type TableRootSkipTargetElement = "span" | JSXElementConstructor<ComponentPropsWithRef<"span">>;

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TableRootOwnerState = {
    /** The table is wider than its container, so it scrolls horizontally. */
    overflowing: boolean;
    /** The header row stays in view while the page scrolls. */
    stickyHeader: boolean;
    /** The toolbar stays in view while the page scrolls; `false` without a toolbar. */
    stickyToolbar: boolean;
};

export interface TableRootSlots<
    Toolbar extends TableRootDivElement = "div",
    Footer extends ElementType = "div",
    ScrollerFrame extends ElementType = "div",
    Scroller extends TableRootDivElement = "div",
    Table extends TableRootTableElement = "table",
    SkipLink extends TableRootSkipLinkElement = "a",
    SkipTarget extends TableRootSkipTargetElement = "span",
> {
    /**
     * Element for the `toolbar` slot.
     *
     * @defaultValue `div`
     */
    toolbar?: Toolbar;
    /**
     * Element for the `footer` slot.
     *
     * @defaultValue `div`
     */
    footer?: Footer;
    /**
     * Element for the `scrollerFrame` slot.
     *
     * @defaultValue `div`
     */
    scrollerFrame?: ScrollerFrame;
    /**
     * Element for the `scroller` slot.
     *
     * @defaultValue `div`
     */
    scroller?: Scroller;
    /**
     * Element for the `table` slot.
     *
     * @defaultValue `table`
     */
    table?: Table;
    /**
     * Element for the `skipLink` slot.
     *
     * @defaultValue `a`
     */
    skipLink?: SkipLink;
    /**
     * Element for the `skipTarget` slot.
     *
     * @defaultValue `span`
     */
    skipTarget?: SkipTarget;
}

export interface TableRootSlotProps<
    Toolbar extends TableRootDivElement = "div",
    Footer extends ElementType = "div",
    ScrollerFrame extends ElementType = "div",
    Scroller extends TableRootDivElement = "div",
    Table extends TableRootTableElement = "table",
    SkipLink extends TableRootSkipLinkElement = "a",
    SkipTarget extends TableRootSkipTargetElement = "span",
> {
    /**
     * Props for the root, which holds the scrolling area.
     *
     * @defaultValue `div`
     */
    root?: SlotPropsValue<TableRootOwnerState, "div">;
    /** Props for the `toolbar` slot, the area above the table. */
    toolbar?: SlotPropsValue<TableRootOwnerState, Toolbar>;
    /** Props for the `footer` slot, the area below the table. */
    footer?: SlotPropsValue<TableRootOwnerState, Footer>;
    /** Props for the `scrollerFrame` slot, which draws the focus ring of the scrolling area. */
    scrollerFrame?: SlotPropsValue<TableRootOwnerState, ScrollerFrame>;
    /** Props for the `scroller` slot, the area that scrolls the table horizontally. */
    scroller?: SlotPropsValue<TableRootOwnerState, Scroller>;
    /** Props for the `table` slot. */
    table?: SlotPropsValue<TableRootOwnerState, Table>;
    /** Props for the `skipLink` slot, the link before the table that moves focus past it. It shows only while it has focus. */
    skipLink?: SlotPropsValue<TableRootOwnerState, SkipLink>;
    /** Props for the `skipTarget` slot after the table, where the skip link moves focus. Its text is visually hidden. */
    skipTarget?: SlotPropsValue<TableRootOwnerState, SkipTarget>;
}

/**
 * The width of a table column.
 */
export interface TableColumnWidth {
    /** Width in pixels or as a CSS length. Without it, the column shares the space left by the columns that have one. */
    width?: number | string;
    /**
     * Smallest width in pixels of a column without `width`. The table scrolls horizontally instead of making the column narrower.
     *
     * @defaultValue `80`
     */
    minWidth?: number;
}

const defaultColumnMinWidth = 80;

export interface TableRootLabels {
    /** Text of the link before the table that moves focus past it. With several tables on a page, name the table, e.g. `Skip job ads`. */
    skipTable: string;
    /** Read when the skip link moved focus past the table. With several tables on a page, name the table, e.g. `End of job ads`. */
    tableEnd: string;
}

const defaultLabels: TableRootLabels = {
    skipTable: "Skip table",
    tableEnd: "End of table",
};

export interface TableRootProps<
    Toolbar extends TableRootDivElement = "div",
    Footer extends ElementType = "div",
    ScrollerFrame extends ElementType = "div",
    Scroller extends TableRootDivElement = "div",
    Table extends TableRootTableElement = "table",
    SkipLink extends TableRootSkipLinkElement = "a",
    SkipTarget extends TableRootSkipTargetElement = "span",
> extends Omit<TableHTMLAttributes<HTMLTableElement>, "className" | "style" | "children"> {
    /** The column widths, one for each column, in their order. */
    columnWidths: TableColumnWidth[];
    /** The table's name for screen readers. The table needs a name, from `aria-label` or `aria-labelledby`. */
    "aria-label"?: string;
    /** The ids of the elements whose text is the table's name, e.g. a heading. The table needs a name, from `aria-label` or `aria-labelledby`. */
    "aria-labelledby"?: string;
    /** The `TableBody`, usually after a `TableHeader` with the column titles. */
    children: ReactNode;
    /**
     * Content above the table, e.g. a `FilterBar`. Use it instead of the page layout's toolbar when it should stay in view with the
     * header (see `stickyToolbar`).
     */
    toolbar?: ReactNode;
    /** Content below the table, e.g. a `Pagination`. */
    footer?: ReactNode;
    /**
     * Lets the header row scroll with the page. Without it, the header row stays in view below the top bar of the `AppShell` while the
     * page scrolls past the table, except in windows lower than 30rem. In a scroll container, e.g. the body of a `Drawer`, it sticks to
     * the top of the container instead; set `--dextinity-table-root-sticky-offset` to `0px` there when the container has no top bar.
     */
    disableStickyHeader?: boolean;
    /**
     * Keeps the `toolbar` in view as well, with the header below it.
     */
    stickyToolbar?: boolean;
    /** The built-in texts. */
    labels?: Partial<TableRootLabels>;
    /** Leaves out the link before the table that moves focus past it, e.g. for a short table with few links or buttons. */
    hideSkipLink?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Styles of the root. */
    style?: CSSProperties;
    /** Sets which element a named inner part renders as. */
    slots?: TableRootSlots<Toolbar, Footer, ScrollerFrame, Scroller, Table, SkipLink, SkipTarget>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TableRootSlotProps<Toolbar, Footer, ScrollerFrame, Scroller, Table, SkipLink, SkipTarget>;
}

function toLength(width: number | string) {
    return typeof width === "number" ? `${width}px` : width;
}

// The columns without a `width` share the remaining space equally, so each gets as wide as the widest minimum among them
function getMinTableWidth(columnWidths: TableColumnWidth[]) {
    const fixedWidths = columnWidths.flatMap((column) => (column.width != null ? [toLength(column.width)] : []));
    const autoMinWidths = columnWidths.filter((column) => column.width == null).map((column) => column.minWidth ?? defaultColumnMinWidth);
    return `calc(${[...fixedWidths, `${autoMinWidths.length * Math.max(0, ...autoMinWidths)}px`].join(" + ")})`;
}

/**
 * Shows rows of data in columns. When the columns don't fit, the table scrolls horizontally, and its scrolling area takes keyboard
 * focus. A link before the table, shown while it has focus, moves focus past it.
 */
export const TableRoot: <
    Toolbar extends TableRootDivElement = "div",
    Footer extends ElementType = "div",
    ScrollerFrame extends ElementType = "div",
    Scroller extends TableRootDivElement = "div",
    Table extends TableRootTableElement = "table",
    SkipLink extends TableRootSkipLinkElement = "a",
    SkipTarget extends TableRootSkipTargetElement = "span",
>(
    props: TableRootProps<Toolbar, Footer, ScrollerFrame, Scroller, Table, SkipLink, SkipTarget> & RefAttributes<HTMLTableElement>,
) => ReactNode = forwardRef(function TableRoot<
    Toolbar extends TableRootDivElement = "div",
    Footer extends ElementType = "div",
    ScrollerFrame extends ElementType = "div",
    Scroller extends TableRootDivElement = "div",
    Table extends TableRootTableElement = "table",
    SkipLink extends TableRootSkipLinkElement = "a",
    SkipTarget extends TableRootSkipTargetElement = "span",
>(
    {
        columnWidths,
        children,
        toolbar,
        footer,
        disableStickyHeader,
        stickyToolbar,
        hideSkipLink,
        labels: labelsProp,
        className,
        style,
        slots,
        slotProps,
        ...restProps
    }: TableRootProps<Toolbar, Footer, ScrollerFrame, Scroller, Table, SkipLink, SkipTarget>,
    ref: ForwardedRef<HTMLTableElement>,
) {
    const rootRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const tableRef = useRef<HTMLTableElement>(null);
    const skipTargetRef = useRef<HTMLSpanElement>(null);
    const skipTargetId = useId();
    const labels = { ...defaultLabels, ...labelsProp };
    useImperativeHandle(ref, () => tableRef.current as HTMLTableElement);
    const overflowing = useOverflowing(scrollerRef, tableRef);
    const stickyHeader = !disableStickyHeader;
    const hasToolbar = hasRenderableContent(toolbar);
    const ownerState: TableRootOwnerState = { overflowing, stickyHeader, stickyToolbar: stickyToolbar === true && hasToolbar };
    useStickyHeader({ rootRef, toolbarRef, tableRef, stickyHeader, stickyToolbar: ownerState.stickyToolbar, overflowing });

    const ToolbarSlot: ElementType = slots?.toolbar ?? "div";
    const FooterSlot: ElementType = slots?.footer ?? "div";
    const ScrollerFrameSlot: ElementType = slots?.scrollerFrame ?? "div";
    const ScrollerSlot: ElementType = slots?.scroller ?? "div";
    const TableSlot: ElementType = slots?.table ?? "table";
    const SkipLinkSlot: ElementType = slots?.skipLink ?? "a";
    const SkipTargetSlot: ElementType = slots?.skipTarget ?? "span";

    const rootProps = resolveSlotProps<TableRootOwnerState, "div", "div">({
        ownProps: { className: clsx(styles.root, className), style },
        slotProps: slotProps?.root,
        ownerState,
    });
    const toolbarProps = resolveSlotProps<TableRootOwnerState, Toolbar, "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const footerProps = resolveSlotProps<TableRootOwnerState, Footer, "div">({
        ownProps: { className: styles.footer },
        slotProps: slotProps?.footer,
        ownerState,
    });
    const scrollerFrameProps = resolveSlotProps<TableRootOwnerState, ScrollerFrame, "div">({
        ownProps: { className: styles.scrollerFrame },
        slotProps: slotProps?.scrollerFrame,
        ownerState,
    });
    const tableProps = resolveSlotProps<TableRootOwnerState, Table, "table">({
        ownProps: {
            ...restProps,
            className: styles.table,
            style: {
                [columnWidths.length > 0 && columnWidths.every((column) => column.width != null) ? "--_table-width" : "--_min-table-width"]:
                    getMinTableWidth(columnWidths),
            },
        },
        slotProps: slotProps?.table,
        ownerState,
    });

    const setRootRef = useMergedRef(rootRef, rootProps.ref);
    const setToolbarRef = useMergedRef(toolbarRef, toolbarProps.ref);
    const setTableRef = useMergedRef(tableRef, tableProps.ref);

    const ariaLabel = tableProps["aria-label"];
    const ariaLabelledBy = tableProps["aria-labelledby"];
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" && ariaLabel == null && ariaLabelledBy == null) {
            console.warn("TableRoot: name the table with `aria-label` or `aria-labelledby`.");
        }
    }, [ariaLabel, ariaLabelledBy]);

    const scrollerProps = resolveSlotProps<TableRootOwnerState, Scroller, "div">({
        ownProps: {
            className: styles.scroller,
            ...(overflowing && { tabIndex: 0, role: "region", "aria-label": ariaLabel, "aria-labelledby": ariaLabelledBy }),
        },
        slotProps: slotProps?.scroller,
        ownerState,
    });
    const setScrollerRef = useMergedRef(scrollerRef, scrollerProps.ref);
    const skipLinkProps = resolveSlotProps<TableRootOwnerState, SkipLink, "a">({
        ownProps: {
            href: `#${skipTargetId}`,
            className: styles.skipLink,
            // Moves focus without changing the address, which a router may take for a navigation
            onClick: (event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                skipTargetRef.current?.focus();
            },
        },
        slotProps: slotProps?.skipLink,
        ownerState,
    });
    const skipTargetProps = resolveSlotProps<TableRootOwnerState, SkipTarget, "span">({
        ownProps: {
            id: skipTargetId,
            tabIndex: -1,
            className: styles.skipTarget,
            // Without a role, the `span` can't take a name from `aria-label`
            role: "group",
            "aria-label": labels.tableEnd,
        },
        slotProps: slotProps?.skipTarget,
        ownerState,
    });
    const setSkipTargetRef = useMergedRef(skipTargetRef, skipTargetProps.ref);

    return (
        <div
            {...rootProps}
            ref={setRootRef}
            data-overflowing={overflowing ? "" : undefined}
            data-stickyheader={stickyHeader ? "" : undefined}
            data-stickytoolbar={ownerState.stickyToolbar ? "" : undefined}
        >
            {hasToolbar && (
                <ToolbarSlot {...toolbarProps} ref={setToolbarRef}>
                    {toolbar}
                </ToolbarSlot>
            )}
            <ScrollerFrameSlot {...scrollerFrameProps}>
                {!hideSkipLink && <SkipLinkSlot {...skipLinkProps}>{labels.skipTable}</SkipLinkSlot>}
                <ScrollerSlot {...scrollerProps} ref={setScrollerRef}>
                    <TableSlot {...tableProps} ref={setTableRef}>
                        <colgroup>
                            {columnWidths.map((column, index) => (
                                <col
                                    key={index}
                                    className={styles.column}
                                    style={column.width != null ? { "--_column-width": toLength(column.width) } : undefined}
                                />
                            ))}
                        </colgroup>
                        {children}
                    </TableSlot>
                </ScrollerSlot>
            </ScrollerFrameSlot>
            {!hideSkipLink && <SkipTargetSlot {...skipTargetProps} ref={setSkipTargetRef} />}
            {hasRenderableContent(footer) && <FooterSlot {...footerProps}>{footer}</FooterSlot>}
        </div>
    );
});
