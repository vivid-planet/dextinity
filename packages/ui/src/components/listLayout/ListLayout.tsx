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
    useRef,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import { StuckHeaderContext, useStuckHeader } from "../../utils/useStuckHeader";
import styles from "./ListLayout.module.scss";

type ListLayoutHeaderElement = "div" | JSXElementConstructor<ComponentPropsWithRef<"div">>;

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

export interface ListLayoutSlots<
    Header extends ListLayoutHeaderElement = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `toolbar` slot.
     *
     * @defaultValue `div`
     */
    toolbar?: Toolbar;
    /**
     * Element for the `content` slot.
     *
     * @defaultValue `div`
     */
    content?: Content;
}

export interface ListLayoutSlotProps<
    Header extends ListLayoutHeaderElement = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<ListLayoutOwnerState, Header>;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<ListLayoutOwnerState, Toolbar>;
    /** Props for the `content` slot, which holds the list. */
    content?: SlotPropsValue<ListLayoutOwnerState, Content>;
}

export interface ListLayoutProps<
    Header extends ListLayoutHeaderElement = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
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
    /** Sets which element a named inner part renders as. */
    slots?: ListLayoutSlots<Header, Toolbar, Content>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: ListLayoutSlotProps<Header, Toolbar, Content>;
}

/**
 * The layout of a list page, which shows the structured content of one type as a table: the page header, a toolbar with search and
 * filters, then the list.
 */
export const ListLayout: <Header extends ListLayoutHeaderElement = "div", Toolbar extends ElementType = "div", Content extends ElementType = "div">(
    props: ListLayoutProps<Header, Toolbar, Content> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function ListLayout<
    Header extends ListLayoutHeaderElement = "div",
    Toolbar extends ElementType = "div",
    Content extends ElementType = "div",
>(
    { header, toolbar, stickyHeader = false, children, className, slots, slotProps, ...restProps }: ListLayoutProps<Header, Toolbar, Content>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const rootRef = useRef<HTMLDivElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const headerRef = useRef<HTMLDivElement>(null);
    const headerStuck = useStuckHeader(rootRef, headerRef, stickyHeader);
    const ownerState: ListLayoutOwnerState = { toolbar: toolbar != null, stickyHeader, headerStuck };

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const ToolbarSlot: ElementType = slots?.toolbar ?? "div";
    const ContentSlot: ElementType = slots?.content ?? "div";

    const headerProps = resolveSlotProps<ListLayoutOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const setHeaderRef = useMergedRef(headerRef, headerProps.ref);
    const toolbarProps = resolveSlotProps<ListLayoutOwnerState, Toolbar, "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const contentProps = resolveSlotProps<ListLayoutOwnerState, Content, "div">({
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
            <HeaderSlot {...headerProps} ref={setHeaderRef} data-stuck={ownerState.headerStuck ? "" : undefined}>
                <StuckHeaderContext.Provider value={ownerState.headerStuck}>{header}</StuckHeaderContext.Provider>
            </HeaderSlot>
            {toolbar != null && <ToolbarSlot {...toolbarProps}>{toolbar}</ToolbarSlot>}
            <ContentSlot {...contentProps}>{children}</ContentSlot>
        </div>
    );
});
