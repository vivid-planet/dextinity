import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useRef, useState } from "react";

import styles from "./cmsPrototype.module.scss";

export const sidebarWidths = { min: 240, default: 272, max: 640 };
/** The preview's width at which it still shows a phone. */
export const minPreviewWidth = 360;

const keyboardStep = 24;

interface SidebarResizeHandleProps {
    sidebarRef: RefObject<HTMLDivElement | null>;
    width: number;
    /** Called with `undefined` on a double click, which restores the default width. */
    onWidthChange: (width: number | undefined) => void;
}

/** The handle between the sidebar and the preview, which works like the layout's handle between the preview and the editor. */
export function SidebarResizeHandle({ sidebarRef, width, onWidthChange }: SidebarResizeHandleProps) {
    const drag = useRef<{ startX: number; startWidth: number } | null>(null);

    const [shownWidth, setShownWidth] = useState(width);

    useEffect(() => {
        const sidebar = sidebarRef.current;
        if (sidebar == null) {
            return;
        }
        const observer = new ResizeObserver(() => setShownWidth(Math.round(sidebar.getBoundingClientRect().width)));
        observer.observe(sidebar);
        return () => observer.disconnect();
    }, [sidebarRef]);

    // The window can be too narrow for the chosen width, so the sidebar's real width counts
    function currentWidth() {
        return sidebarRef.current?.getBoundingClientRect().width ?? width;
    }

    function change(next: number) {
        const row = sidebarRef.current?.parentElement;
        const gap = row != null ? Number.parseFloat(getComputedStyle(row).columnGap) || 0 : 0;
        const room = row != null ? row.getBoundingClientRect().width - gap - minPreviewWidth : sidebarWidths.max;
        onWidthChange(Math.round(Math.max(sidebarWidths.min, Math.min(sidebarWidths.max, room, next))));
    }

    function onPointerDown(event: PointerEvent<HTMLDivElement>) {
        if (event.button === 0) {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { startX: event.clientX, startWidth: currentWidth() };
        }
    }

    function onPointerMove(event: PointerEvent<HTMLDivElement>) {
        if (drag.current != null) {
            change(drag.current.startWidth + event.clientX - drag.current.startX);
        }
    }

    function endDrag() {
        drag.current = null;
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const next = {
            ArrowLeft: currentWidth() - keyboardStep,
            ArrowRight: currentWidth() + keyboardStep,
            Home: sidebarWidths.min,
            End: sidebarWidths.max,
        }[event.key];
        if (next != null) {
            event.preventDefault();
            change(next);
        }
    }

    return (
        <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Width of the sidebar"
            aria-valuenow={shownWidth}
            aria-valuemin={sidebarWidths.min}
            aria-valuemax={sidebarWidths.max}
            className={styles.sidebarResizeHandle}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={() => onWidthChange(undefined)}
            onKeyDown={onKeyDown}
        />
    );
}
