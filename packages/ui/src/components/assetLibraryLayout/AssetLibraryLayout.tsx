import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { useMergedRef } from "../../utils/useMergedRef";
import styles from "./AssetLibraryLayout.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type AssetLibraryLayoutOwnerState = {
    /** Whether the window has a toolbar. */
    toolbar: boolean;
    /** Whether the window has a path bar. */
    pathBar: boolean;
    /** Whether the window has a footer. */
    footer: boolean;
    /** Whether the window ends at the bottom of the viewport in wide windows. */
    fillViewport: boolean;
};

export interface AssetLibraryLayoutSlotProps {
    /** Props for the `header` slot. */
    header?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
    /** Props for the `window` slot, the card with the toolbar, the path bar, the content, and the footer. */
    window?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
    /** Props for the `toolbar` slot. */
    toolbar?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
    /** Props for the `pathBar` slot. */
    pathBar?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
    /** Props for the `content` slot, which holds the folders and files. */
    content?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
    /** Props for the `footer` slot. */
    footer?: SlotPropsValue<AssetLibraryLayoutOwnerState, "div">;
}

export interface AssetLibraryLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children"> {
    /** The page header with the scope, the count, "New folder", and "Upload", e.g. a `PageHeader`. */
    header: ReactNode;
    /** At the top of the window: the search across all assets, the switch between tiles and list, and the filters, e.g. a `FilterBar`. */
    toolbar?: ReactNode;
    /** Below the toolbar: the way up and the path of the current folder, e.g. an `IconButton` and `Breadcrumbs`. */
    pathBar?: ReactNode;
    /** At the bottom of the window: the paging and the tile size, e.g. a `Pagination` and a `Slider`. */
    footer?: ReactNode;
    /**
     * In wide windows, the window ends at the bottom of the viewport, and only the content scrolls, so the toolbar and the footer stay
     * in view. In narrow windows, and without it, the page scrolls, and the toolbar and the footer stick to the viewport's edges.
     *
     * @defaultValue `true`
     */
    fillViewport?: boolean;
    /**
     * The folders and files of the current folder, search, or filter, as tiles or as a `Table`, or an `EmptyState`. Wrap them in a
     * `Dropzone` with `overlay` to upload files dropped onto them.
     */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: AssetLibraryLayoutSlotProps;
}

/**
 * Keeps the distance of the window from the top of the document in `--_window-top` on the root, which the window's height reads, and
 * the toolbar's height in `--_toolbar-block-size`, which the sticky content below the toolbar adds to its distance from the top.
 */
function useWindowMeasures(
    rootRef: RefObject<HTMLElement | null>,
    windowRef: RefObject<HTMLElement | null>,
    toolbarRef: RefObject<HTMLElement | null>,
) {
    useLayoutEffect(() => {
        const root = rootRef.current;
        const windowElement = windowRef.current;
        if (root == null || windowElement == null || typeof ResizeObserver === "undefined") {
            return;
        }
        const measure = () => {
            root.style.setProperty("--_window-top", `${windowElement.getBoundingClientRect().top + window.scrollY}px`);
            const toolbar = toolbarRef.current;
            root.style.setProperty("--_toolbar-block-size", `${toolbar?.offsetHeight ?? 0}px`);
        };
        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(root);
        resizeObserver.observe(root.ownerDocument.documentElement);
        if (toolbarRef.current != null) {
            resizeObserver.observe(toolbarRef.current);
        }
        measure();
        window.addEventListener("resize", measure);
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener("resize", measure);
            root.style.removeProperty("--_window-top");
            root.style.removeProperty("--_toolbar-block-size");
        };
    }, [rootRef, windowRef, toolbarRef]);
}

/**
 * The layout of a library of files and folders, e.g. the assets: the page header, then a window with a toolbar, a path bar, the
 * folders and files, and a footer. In wide windows, the window ends at the bottom of the viewport and its content scrolls; in narrow
 * ones, the page scrolls.
 */
export const AssetLibraryLayout = forwardRef<HTMLDivElement, AssetLibraryLayoutProps>(function AssetLibraryLayout(
    { header, toolbar, pathBar, footer, fillViewport = true, children, className, slotProps, ...restProps },
    ref,
) {
    const rootRef = useRef<HTMLDivElement>(null);
    const setRootRef = useMergedRef(rootRef, ref);
    const windowRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    useWindowMeasures(rootRef, windowRef, toolbarRef);
    const ownerState: AssetLibraryLayoutOwnerState = {
        toolbar: toolbar != null,
        pathBar: pathBar != null,
        footer: footer != null,
        fillViewport,
    };

    const headerProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.header },
        slotProps: slotProps?.header,
        ownerState,
    });
    const windowProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.window },
        slotProps: slotProps?.window,
        ownerState,
    });
    const setWindowRef = useMergedRef(windowRef, windowProps.ref);
    const toolbarProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.toolbar },
        slotProps: slotProps?.toolbar,
        ownerState,
    });
    const setToolbarRef = useMergedRef(toolbarRef, toolbarProps.ref);
    const pathBarProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.pathBar },
        slotProps: slotProps?.pathBar,
        ownerState,
    });
    const contentProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.content },
        slotProps: slotProps?.content,
        ownerState,
    });
    const footerProps = resolveSlotProps<AssetLibraryLayoutOwnerState, "div", "div">({
        ownProps: { className: styles.footer },
        slotProps: slotProps?.footer,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={setRootRef}
            data-toolbar={ownerState.toolbar ? "" : undefined}
            data-pathbar={ownerState.pathBar ? "" : undefined}
            data-footer={ownerState.footer ? "" : undefined}
            data-fillviewport={ownerState.fillViewport ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <div {...headerProps}>{header}</div>
            <div {...windowProps} ref={setWindowRef}>
                {toolbar != null && (
                    <div {...toolbarProps} ref={setToolbarRef}>
                        {toolbar}
                    </div>
                )}
                {pathBar != null && <div {...pathBarProps}>{pathBar}</div>}
                <div {...contentProps}>{children}</div>
                {footer != null && <div {...footerProps}>{footer}</div>}
            </div>
        </div>
    );
});
