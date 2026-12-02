import { type RefObject, useLayoutEffect } from "react";

// Same breakpoint as `$short-viewport` in `TableRoot.module.scss`
const shortViewportQuery = "(max-height: 30rem)";

// The element that `position: sticky` sticks the header to, or `null` for the window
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
    tableRef: RefObject<HTMLTableElement | null>;
    stickyHeader: boolean;
    overflowing: boolean;
}

/**
 * While the table fits its container, measures the sticky header into `--_header-height` on the root, which the scroll margins of
 * the rows read, and sets `data-stuck` on the header while it is held in place. The header sticks to the nearest scroll container
 * around the table, or to the window.
 */
export function useStickyHeader({ rootRef, tableRef, stickyHeader, overflowing }: UseStickyHeaderOptions) {
    useLayoutEffect(() => {
        const root = rootRef.current;
        const table = tableRef.current;
        if (
            root == null ||
            table == null ||
            !stickyHeader ||
            overflowing ||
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
            header?.toggleAttribute("data-stuck", heldDistance > 0);
        };
        const measure = () => {
            scrollContainer = getScrollContainer(root);
            scrollContainerInset =
                scrollContainer != null ? scrollContainer.clientTop + (parseFloat(getComputedStyle(scrollContainer).paddingTop) || 0) : 0;
            root.style.setProperty("--_header-height", `${table.tHead?.getBoundingClientRect().height ?? 0}px`);
            updateHeader();
        };

        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(table);
        measure();
        shortViewport.addEventListener("change", updateHeader);
        // Capture also catches the scrolling of a scroll container around the table
        document.addEventListener("scroll", updateHeader, { capture: true, passive: true });
        window.addEventListener("resize", updateHeader);
        return () => {
            resizeObserver.disconnect();
            shortViewport.removeEventListener("change", updateHeader);
            document.removeEventListener("scroll", updateHeader, { capture: true });
            window.removeEventListener("resize", updateHeader);
            root.style.removeProperty("--_header-height");
            table.tHead?.removeAttribute("data-stuck");
        };
    }, [rootRef, tableRef, stickyHeader, overflowing]);
}
