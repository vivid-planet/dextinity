import { Dialog as BaseDialog } from "@base-ui/react/dialog";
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
    type RefObject,
    useEffect,
    useRef,
    useState,
} from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useThemePortalContainer } from "../../utils/themePortalContainer";
import { useMergedRef } from "../../utils/useMergedRef";
import { Icon } from "../icon/Icon";
import { IconButton } from "../iconButton/IconButton";
import styles from "./TreeDetailLayout.module.scss";

// The width of the `@container` query in the stylesheet below which the detail no longer fits next to the tree
const narrowLayoutWidth = 860;

export interface TreeDetailLayoutLabels {
    /** Accessible name of the button that closes the detail's bottom sheet in narrow layouts. */
    closeDetail: string;
    /** Accessible name of the detail's bottom sheet when `detailLabel` is left out. */
    detail: string;
}

const defaultLabels: TreeDetailLayoutLabels = {
    closeDetail: "Close",
    detail: "Details",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type TreeDetailLayoutOwnerState = {
    /** Whether the page has a toolbar above the tree. */
    toolbar: boolean;
    /** The surface of the card around the toolbar and the tree. */
    surface: TreeDetailLayoutSurface;
    /** Whether the detail shows in a bottom sheet rather than next to or below the tree, in narrow layouts with `onDetailOpenChange`. */
    detailInSheet: boolean;
};

type TreeDetailLayoutSurface = "glass" | "solid" | "none";

type TreeDetailLayoutSheetElement = JSXElementConstructor<ComponentPropsWithRef<typeof BaseDialog.Popup>>;

export interface TreeDetailLayoutSlots<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
    Sheet extends TreeDetailLayoutSheetElement = typeof BaseDialog.Popup,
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
    /**
     * Element for the `sheet` slot.
     *
     * @defaultValue base-ui `Dialog.Popup`
     */
    sheet?: Sheet;
}

export interface TreeDetailLayoutSlotProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
    Sheet extends TreeDetailLayoutSheetElement = typeof BaseDialog.Popup,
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
    /** Props for the `sheet` slot, the bottom sheet that holds the detail in narrow layouts. */
    sheet?: SlotPropsValue<TreeDetailLayoutOwnerState, Sheet>;
}

export interface TreeDetailLayoutProps<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
    Sheet extends TreeDetailLayoutSheetElement = typeof BaseDialog.Popup,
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
    /** The accessible name of the detail, e.g. the selected page's title. Without it, the bottom sheet is named by `labels.detail`. */
    detailLabel?: string;
    /**
     * Whether the detail's bottom sheet is open in narrow layouts. Open it when the user selects a node. Wide layouts always show the
     * detail next to the tree.
     */
    detailOpen?: boolean;
    /**
     * Called when the bottom sheet requests to close, on its close button, Escape, or a tap outside. With it, narrow layouts show the
     * detail in a bottom sheet instead of below the tree, where a long tree would push it out of reach.
     */
    onDetailOpenChange?: (open: boolean) => void;
    /**
     * The tree, e.g. a `TreeView`, without a card of its own. Selecting a node shows it in the detail; checking nodes is separate from
     * that.
     */
    children?: ReactNode;
    /** The built-in texts. */
    labels?: Partial<TreeDetailLayoutLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: TreeDetailLayoutSlots<Header, Body, Main, Toolbar, Tree, Detail, Sheet>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: TreeDetailLayoutSlotProps<Header, Body, Main, Toolbar, Tree, Detail, Sheet>;
}

/**
 * The layout of a tree page, e.g. the page tree: the page header, and a card with a toolbar and the tree, with the detail of the selected
 * node next to it. In narrow layouts the detail moves into a bottom sheet with `onDetailOpenChange`, else below the tree.
 */
export const TreeDetailLayout: <
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
    Sheet extends TreeDetailLayoutSheetElement = typeof BaseDialog.Popup,
>(
    props: TreeDetailLayoutProps<Header, Body, Main, Toolbar, Tree, Detail, Sheet> & RefAttributes<HTMLDivElement>,
) => ReactNode = forwardRef(function TreeDetailLayout<
    Header extends ElementType = "div",
    Body extends ElementType = "div",
    Main extends ElementType = "div",
    Toolbar extends ElementType = "div",
    Tree extends ElementType = "div",
    Detail extends ElementType = "aside",
    Sheet extends TreeDetailLayoutSheetElement = typeof BaseDialog.Popup,
>(
    {
        header,
        toolbar,
        surface = "glass",
        children,
        detail,
        detailLabel,
        detailOpen = false,
        onDetailOpenChange,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: TreeDetailLayoutProps<Header, Body, Main, Toolbar, Tree, Detail, Sheet>,
    ref: ForwardedRef<HTMLDivElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const rootRef = useRef<HTMLDivElement>(null);
    const mergedRef = useMergedRef(rootRef, ref);
    const { anchorRef, container } = useThemePortalContainer<HTMLSpanElement>();
    const narrow = useNarrowLayout(rootRef);
    const ownerState: TreeDetailLayoutOwnerState = { toolbar: toolbar != null, surface, detailInSheet: narrow && onDetailOpenChange != null };

    const HeaderSlot: ElementType = slots?.header ?? "div";
    const BodySlot: ElementType = slots?.body ?? "div";
    const MainSlot: ElementType = slots?.main ?? "div";
    const ToolbarSlot: ElementType = slots?.toolbar ?? "div";
    const TreeSlot: ElementType = slots?.tree ?? "div";
    const DetailSlot: ElementType = slots?.detail ?? "aside";
    const SheetSlot: ElementType = slots?.sheet ?? BaseDialog.Popup;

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

    const sheetProps = resolveSlotProps<TreeDetailLayoutOwnerState, Sheet, typeof BaseDialog.Popup>({
        ownProps: { className: styles.sheet, "aria-label": detailLabel ?? labels.detail },
        slotProps: slotProps?.sheet,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={mergedRef}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            data-detailinsheet={ownerState.detailInSheet ? "" : undefined}
            data-surface={ownerState.surface}
            className={clsx(styles.root, className)}
        >
            <span ref={anchorRef} hidden />
            <HeaderSlot {...headerProps}>{header}</HeaderSlot>
            <BodySlot {...bodyProps}>
                <MainSlot {...mainProps}>
                    {toolbar != null && <ToolbarSlot {...toolbarProps}>{toolbar}</ToolbarSlot>}
                    <TreeSlot {...treeProps}>{children}</TreeSlot>
                </MainSlot>
                {!ownerState.detailInSheet && <DetailSlot {...detailProps}>{detail}</DetailSlot>}
            </BodySlot>
            {ownerState.detailInSheet && (
                <BaseDialog.Root open={detailOpen} onOpenChange={(nextOpen) => onDetailOpenChange?.(nextOpen)}>
                    <BaseDialog.Portal container={container}>
                        <BaseDialog.Backdrop className={styles.sheetBackdrop} />
                        <SheetSlot {...sheetProps}>
                            <div className={styles.sheetHeader}>
                                <BaseDialog.Close
                                    render={
                                        <IconButton variant="text" color="secondary" size="small" aria-label={labels.closeDetail}>
                                            <Icon name="close" />
                                        </IconButton>
                                    }
                                />
                            </div>
                            <div className={styles.sheetBody}>{detail}</div>
                        </SheetSlot>
                    </BaseDialog.Portal>
                </BaseDialog.Root>
            )}
        </div>
    );
});

function useNarrowLayout(rootRef: RefObject<HTMLElement | null>) {
    const [narrow, setNarrow] = useState(false);
    useEffect(() => {
        const root = rootRef.current;
        if (root == null || typeof ResizeObserver === "undefined") {
            return;
        }
        const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width <= narrowLayoutWidth));
        observer.observe(root);
        return () => observer.disconnect();
    }, [rootRef]);
    return narrow;
}
