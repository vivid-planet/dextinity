import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, useRef } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { StuckHeaderContext, useStuckHeader } from "../../utils/useStuckHeader";
import styles from "./ListLayout.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type ListLayoutOwnerState = {
    /** Whether the page has a toolbar. */
    toolbar: boolean;
    /** Whether the header stays in view while the page scrolls. */
    stickyHeader: boolean;
    /** Whether the sticky header is held in place, i.e. the page has scrolled past where it sits. */
    headerStuck: boolean;
};

export interface ListLayoutSlotProps {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<ListLayoutOwnerState, "div">;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<ListLayoutOwnerState, "div">;
    /** Props for the `content` slot, which holds the list. */
    content?: SlotPropsValue<ListLayoutOwnerState, "div">;
}

export interface ListLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The page header with the scope, the count, and the primary action, e.g. a `PageHeader`. */
    header: ReactNode;
    /** Search and filters above the list, e.g. a `FilterBar`. */
    toolbar?: ReactNode;
    /**
     * Keeps the header in view while the page scrolls, below the top bar. While it sticks, it gets a background, and the sticky
     * toolbar and header of a `Table` in the list stick below it. Use it for long lists whose primary action, e.g. "New job ad",
     * should stay at hand.
     */
    stickyHeader?: boolean;
    /** The list, e.g. a table with its selection, sorting, row menu, and paging. A row opens the edit page. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ListLayoutSlotProps;
}

/**
 * The layout of a list page, which shows the structured content of one type as a table: the page header, a toolbar with search and
 * filters, then the list.
 */
export const ListLayout = forwardRef<HTMLDivElement, ListLayoutProps>(function ListLayout(
    { header, toolbar, stickyHeader, children, className, slotProps, ...restProps },
    ref,
) {
    const rootRef = useRef<HTMLDivElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const headerRef = useRef<HTMLDivElement>(null);
    const headerStuck = useStuckHeader(rootRef, headerRef, stickyHeader);
    const ownerState: ListLayoutOwnerState = { toolbar: toolbar != null, stickyHeader: stickyHeader === true, headerStuck };

    const headerProps = resolveSlotProps<ListLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const setHeaderRef = useMergedRef(headerRef, headerProps.ref);
    const toolbarProps = resolveSlotProps<ListLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const contentProps = resolveSlotProps<ListLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.content },
        slotProps: slotProps?.content,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={setRootRef}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            data-stickyheader={ownerState.stickyHeader ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <div {...headerProps} ref={setHeaderRef} data-stuck={ownerState.headerStuck ? "" : undefined}>
                <StuckHeaderContext.Provider value={ownerState.headerStuck}>{header}</StuckHeaderContext.Provider>
            </div>
            {toolbar != null && <div {...toolbarProps}>{toolbar}</div>}
            <div {...contentProps}>{children}</div>
        </div>
    );
});
