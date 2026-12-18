"use client";

import { createContext, type RefObject, useEffect, useRef, useState } from "react";

/**
 * Whether the sticky header of the surrounding layout is held in place, so that a header inside it, e.g. a `PageHeader`, can
 * take less room while the page scrolls.
 */
export const StuckHeaderContext = createContext(false);

/**
 * Tells whether a sticky header is held in place, i.e. pushed down from where it sits in its layout's root. Keeps the header's
 * height in `--_header-block-size` on the root, so the sticky content below it stops underneath, and its height before it was
 * held in `--_header-natural-block-size`, so the layout can keep the room of a header that gets smaller while held. Listens to
 * scrolling in any scroll container, so it also works when the page scrolls in an element instead of the window.
 */
export function useStuckHeader(rootRef: RefObject<HTMLElement | null>, headerRef: RefObject<HTMLElement | null>, enabled: boolean) {
    const [stuck, setStuck] = useState(false);
    const stuckRef = useRef(false);
    useEffect(() => {
        const root = rootRef.current;
        const header = headerRef.current;
        if (!enabled || root == null || header == null) {
            stuckRef.current = false;
            setStuck(false);
            return;
        }
        let naturalInlineSize = -1;
        const measure = () => {
            root.style.setProperty("--_header-block-size", `${header.offsetHeight}px`);
            // While held, the header's height before is unknown. When the width changes, its old height no longer fits, so the
            // layout stops making up for the difference rather than keeping a stale room.
            if (!stuckRef.current || root.offsetWidth !== naturalInlineSize) {
                root.style.setProperty("--_header-natural-block-size", `${header.offsetHeight}px`);
                naturalInlineSize = root.offsetWidth;
            }
        };
        const update = () => {
            stuckRef.current = header.getBoundingClientRect().top - root.getBoundingClientRect().top > 0.5;
            setStuck(stuckRef.current);
        };
        const resizeObserver =
            typeof ResizeObserver === "undefined"
                ? undefined
                : new ResizeObserver(() => {
                      measure();
                      update();
                  });
        resizeObserver?.observe(header);
        resizeObserver?.observe(root);
        measure();
        update();
        document.addEventListener("scroll", update, { capture: true, passive: true });
        window.addEventListener("resize", update);
        return () => {
            resizeObserver?.disconnect();
            root.style.removeProperty("--_header-block-size");
            root.style.removeProperty("--_header-natural-block-size");
            document.removeEventListener("scroll", update, { capture: true });
            window.removeEventListener("resize", update);
        };
    }, [rootRef, headerRef, enabled]);
    return stuck;
}
