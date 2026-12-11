import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, type HTMLAttributes, type ReactNode, type RefAttributes } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import styles from "./TreeDetailLayout.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TreeDetailLayoutOwnerState = {
    /** Whether the page has a toolbar above the tree. */
    toolbar: boolean;
    /** The surface of the card around the toolbar and the tree. */
    surface: TreeDetailLayoutSurface;
};

type TreeDetailLayoutSurface = "glass" | "solid" | "none";

export interface TreeDetailLayoutSlots<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `div`
     */
    header?: Header;
    /**
     * Element for the `body` slot.
     *
     * @defaultValue `div`
     */
    body?: Body;
    /**
     * Element for the `main` slot.
     *
     * @defaultValue `div`
     */
    main?: Main;
    /**
     * Element for the `toolbar` slot.
     *
     * @defaultValue `div`
     */
    toolbar?: Toolbar;
    /**
     * Element for the `tree` slot.
     *
     * @defaultValue `div`
     */
    tree?: Tree;
    /**
     * Element for the `detail` slot.
     *
     * @defaultValue `aside`
     */
    detail?: Detail;
}

export interface TreeDetailLayoutSlotProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
> {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<TreeDetailLayoutOwnerState, Header>;
    /** Props for the `body` slot, which holds the tree column and the detail. */
    body?: SlotPropsValue<TreeDetailLayoutOwnerState, Body>;
    /** Props for the `main` slot, the card with the toolbar and the tree. */
    main?: SlotPropsValue<TreeDetailLayoutOwnerState, Main>;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<TreeDetailLayoutOwnerState, Toolbar>;
    /** Props for the `tree` slot. */
    tree?: SlotPropsValue<TreeDetailLayoutOwnerState, Tree>;
    /** Props for the `detail` slot. */
    detail?: SlotPropsValue<TreeDetailLayoutOwnerState, Detail>;
}

export interface TreeDetailLayoutProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
> extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The page header with the scope, the count, and the primary action, e.g. a `PageHeader`. */
    header: ReactNode;
    /** At the top of the tree's card: select all, search, status filter, expand and collapse all, e.g. a `FilterBar`. */
    toolbar?: ReactNode;
    /**
     * The card around the toolbar and the tree: `glass` over the light field, `solid` over a busy background, `none` to place them on
     * the page, e.g. inside a card of your own.
     *
     * @defaultValue `"glass"`
     */
    surface?: TreeDetailLayoutSurface;
    /** The detail of the selected node: path, edit button, published switch, properties. Stays in view while the tree scrolls. */
    detail: ReactNode;
    /** The accessible name of the detail, e.g. the selected page's title. */
    detailLabel?: string;
    /**
     * The tree, e.g. a `TreeView`, without a card of its own. Selecting a node shows it in the detail; checking nodes is separate from
     * that.
     */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TreeDetailLayoutSlots<Header, Body, Main, Toolbar, Tree, Detail>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TreeDetailLayoutSlotProps<Header, Body, Main, Toolbar, Tree, Detail>;
}

/**
 * The layout of a tree page, e.g. the page tree: the page header, and a card with a toolbar and the tree, with the detail of the selected
 * node next to it. In narrow layouts the detail moves below the tree.
 */
export const TreeDetailLayout: <
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
>(
    props: TreeDetailLayoutProps<Header, Body, Main, Toolbar, Tree, Detail> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function TreeDetailLayout<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
>(
    {
        header,
        toolbar,
        surface = "glass",
        children,
        detail,
        detailLabel,
        className,
        slots,
        slotProps,
        ...restProps
    }: TreeDetailLayoutProps<Header, Body, Main, Toolbar, Tree, Detail>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const ownerState: TreeDetailLayoutOwnerState = { toolbar: toolbar != null, surface };

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";
    const MainSlot: ElementType = slots?.main ?? "div";
    const ToolbarSlot: ElementType = slots?.toolbar ?? "div";
    const TreeSlot: ElementType = slots?.tree ?? "div";
    const DetailSlot: ElementType = slots?.detail ?? "aside";

    const headerProps = resolveSlotProps<TreeDetailLayoutOwnerState, Header, "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const bodyProps = resolveSlotProps<TreeDetailLayoutOwnerState, Body, "div">({
        ownProps: { className: styles.body },
        slotProps: slotProps?.body,
        ownerState,
    });
    const mainProps = resolveSlotProps<TreeDetailLayoutOwnerState, Main, "div">({
        ownProps: { className: styles.main },
        slotProps: slotProps?.main,
        ownerState,
    });
    const toolbarProps = resolveSlotProps<TreeDetailLayoutOwnerState, Toolbar, "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const treeProps = resolveSlotProps<TreeDetailLayoutOwnerState, Tree, "div">({
        ownProps: { className: styles.tree },
        slotProps: slotProps?.tree,
        ownerState,
    });
    const detailProps = resolveSlotProps<TreeDetailLayoutOwnerState, Detail, "aside">({
        ownProps: { className: styles.detail, "aria-label": detailLabel },
        slotProps: slotProps?.detail,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            data-surface={ownerState.surface}
            className={clsx(styles.root, className)}
        >
            <HeaderSlot {...headerProps}>{header}</HeaderSlot>
            <BodySlot {...bodyProps}>
                <MainSlot {...mainProps}>
                    {toolbar != null && <ToolbarSlot {...toolbarProps}>{toolbar}</ToolbarSlot>}
                    <TreeSlot {...treeProps}>{children}</TreeSlot>
                </MainSlot>
                <DetailSlot {...detailProps}>{detail}</DetailSlot>
            </BodySlot>
        </div>
    );
});
