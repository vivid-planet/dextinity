"use client";

import { type RefObject, useLayoutEffect, useState } from "react";

type OverflowAxis = "inline" | "both";

/**
 * Whether the content is larger than the inner box of its container: wider for `"inline"`, wider or taller for `"both"`.
 * The content must keep its own size, e.g. a table in a scroll container, or a block that the container cuts off.
 */
export function useOverflowing(
    containerRef: RefObject<HTMLElement | null>,
    contentRef: RefObject<HTMLElement | null>,
    axis: OverflowAxis = "inline",
) {
    const [overflowing, setOverflowing] = useState(false);

    useLayoutEffect(() => {
        const container = containerRef.current;
        const content = contentRef.current;
        if (container == null || content == null || typeof ResizeObserver === "undefined") {
            return;
        }
        const update = () => {
            const { paddingInlineStart, paddingInlineEnd, paddingBlockStart, paddingBlockEnd } = getComputedStyle(container);
            const innerWidth = container.clientWidth - parseFloat(paddingInlineStart) - parseFloat(paddingInlineEnd);
            const innerHeight = container.clientHeight - parseFloat(paddingBlockStart) - parseFloat(paddingBlockEnd);
            setOverflowing(content.offsetWidth > innerWidth || (axis === "both" && content.offsetHeight > innerHeight));
        };
        const resizeObserver = new ResizeObserver(update);
        update();
        resizeObserver.observe(container);
        resizeObserver.observe(content);
        return () => resizeObserver.disconnect();
    }, [containerRef, contentRef, axis]);

    return overflowing;
}
