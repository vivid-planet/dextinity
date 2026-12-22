import { type RefObject, useEffect } from "react";

/**
 * Cuts off the part of the table above its header while the header sticks, so the table seems to end at the header instead of
 * running on behind the top bar. Sets `--_clip-top` on the element, for its `clip-path`.
 */
export function useClipAboveStickyHeader(ref: RefObject<HTMLElement | null>) {
    useEffect(() => {
        // The header cells stick, not the header row, so the clip follows the first cell
        const element = ref.current;
        if (element == null) {
            return;
        }
        let frame = 0;
        function update() {
            frame = 0;
            const header = element?.querySelector("thead th");
            if (element == null || header == null) {
                return;
            }
            const clipTop = Math.max(0, header.getBoundingClientRect().top - element.getBoundingClientRect().top);
            element.style.setProperty("--_clip-top", `${clipTop}px`);
        }
        function schedule() {
            if (frame === 0) {
                frame = requestAnimationFrame(update);
            }
        }
        update();
        document.addEventListener("scroll", schedule, { capture: true, passive: true });
        window.addEventListener("resize", schedule);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("scroll", schedule, { capture: true });
            window.removeEventListener("resize", schedule);
        };
    }, [ref]);
}
