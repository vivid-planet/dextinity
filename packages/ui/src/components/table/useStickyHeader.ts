import { type RefObject, useLayoutEffect } from "react";

// Same breakpoint as `$short-viewport` in `TableRoot.module.scss`
const shortViewportQuery = "(max-height: 30rem)";

// The element that `position: sticky` sticks the toolbar and header to, or `null` for the window
function getScrollContainer(root: HTMLElement) {
    const { body, documentElement } = root.ownerDocument;
    for (
        let ancestor = root.parentElement;
        ancestor != null && ancestor !== body && ancestor !== documentElement;
        ancestor = ancestor.parentElement
    ) {
        const { overflowX, overflowY } = getComputedStyle(ancestor);
        if ([overflowX, overflowY].some((overflow) => overflow !== "visible" && overflow !== "clip")) {
            return ancestor;
        }
    }
    return null;
}

interface UseStickyHeaderOptions {
    rootRef: RefObject<HTMLElement | null>;
    toolbarRef: RefObject<HTMLElement | null>;
    tableRef: RefObject<HTMLTableElement | null>;
    stickyHeader: boolean;
    stickyToolbar: boolean;
    overflowing: boolean;
}

/**
 * Gives the styles of a table the sizes and the state of its sticky toolbar and header. They stick to the nearest scroll container around
 * the table, or to the window. The hook sets:
 * - `--_toolbar-height` and `--_header-height` on the root, which the sticky position of the header and the scroll margins of the rows
 *   read.
 * - `data-inscrollcontainer` on the root while the table is in a scroll container, and `--_scroll-container-padding` with the top padding
 *   of that container.
 * - `data-stuck` on the toolbar and on the header while they are held in place.
 * - `--_header-shift` on the header while it is held in place and the columns overflow. The horizontal scrolling area of the table then
 *   keeps the header from sticking, so the styles move the header down by the distance that it is held in place.
 */
export function useStickyHeader({ rootRef, toolbarRef, tableRef, stickyHeader, stickyToolbar, overflowing }: UseStickyHeaderOptions) {
    useLayoutEffect(() => {
        const root = rootRef.current;
        const toolbar = toolbarRef.current;
        const table = tableRef.current;
        if (
            root == null ||
            table == null ||
            (!stickyHeader && !stickyToolbar) ||
            typeof ResizeObserver === "undefined" ||
            typeof window.matchMedia === "undefined"
        ) {
            return;
        }
        const shortViewport = window.matchMedia(shortViewportQuery);
        let scrollContainer: HTMLElement | null = null;
        // Sticky elements keep clear of the container's padding
        let scrollContainerInset = 0;

        const updateHeader = () => {
            const header = table.tHead;
            const headerHeight = header?.getBoundingClientRect().height ?? 0;
            const stickyTop = parseFloat(getComputedStyle(table).scrollMarginTop) || 0;
            const containerTop = scrollContainer != null ? scrollContainer.getBoundingClientRect().top + scrollContainerInset : 0;
            const tableRect = table.getBoundingClientRect();
            const heldDistance = shortViewport.matches
                ? 0
                : Math.min(Math.max(0, containerTop + stickyTop - tableRect.top), Math.max(0, tableRect.height - headerHeight));
            toolbar?.toggleAttribute("data-stuck", stickyToolbar && heldDistance > 0);
            header?.toggleAttribute("data-stuck", stickyHeader && heldDistance > 0);
            if (stickyHeader && overflowing && heldDistance > 0) {
                header?.style.setProperty("--_header-shift", `${heldDistance}px`);
            } else {
                header?.style.removeProperty("--_header-shift");
            }
        };
        const measure = () => {
            scrollContainer = getScrollContainer(root);
            root.toggleAttribute("data-inscrollcontainer", scrollContainer != null);
            const scrollContainerPadding = scrollContainer != null ? parseFloat(getComputedStyle(scrollContainer).paddingTop) || 0 : 0;
            scrollContainerInset = scrollContainer != null ? scrollContainer.clientTop + scrollContainerPadding : 0;
            root.style.setProperty("--_scroll-container-padding", `${scrollContainerPadding}px`);
            if (stickyHeader) {
                root.style.setProperty("--_header-height", `${table.tHead?.getBoundingClientRect().height ?? 0}px`);
            }
            if (stickyToolbar && toolbar != null) {
                root.style.setProperty("--_toolbar-height", `${toolbar.getBoundingClientRect().height}px`);
            }
            updateHeader();
        };

        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(table);
        resizeObserver.observe(root.ownerDocument.documentElement);
        if (toolbar != null) {
            resizeObserver.observe(toolbar);
        }
        measure();
        shortViewport.addEventListener("change", updateHeader);
        // Capture also catches the scrolling of a scroll container around the table. Browsers scroll on the compositor and fire `scroll`
        // after painting the scrolled frame, so while the columns overflow, the shifted header lags behind fast scrolling
        document.addEventListener("scroll", updateHeader, { capture: true, passive: true });
        window.addEventListener("resize", updateHeader);
        return () => {
            resizeObserver.disconnect();
            shortViewport.removeEventListener("change", updateHeader);
            document.removeEventListener("scroll", updateHeader, { capture: true });
            window.removeEventListener("resize", updateHeader);
            root.style.removeProperty("--_toolbar-height");
            root.style.removeProperty("--_header-height");
            root.removeAttribute("data-inscrollcontainer");
            root.style.removeProperty("--_scroll-container-padding");
            toolbar?.removeAttribute("data-stuck");
            table.tHead?.removeAttribute("data-stuck");
            table.tHead?.style.removeProperty("--_header-shift");
        };
    }, [rootRef, toolbarRef, tableRef, stickyHeader, stickyToolbar, overflowing]);
}
