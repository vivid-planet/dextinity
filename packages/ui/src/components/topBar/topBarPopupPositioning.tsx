import { createContext, type ReactNode, type RefObject, useContext } from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";

const topBarPopupGap = 8;

const TopBarContext = createContext<RefObject<HTMLElement | null> | null>(null);

export function TopBarProvider({ barRef, children }: { barRef: RefObject<HTMLElement | null>; children: ReactNode }) {
    return <TopBarContext.Provider value={barRef}>{children}</TopBarContext.Provider>;
}

/** Keeps the content of a popup from being placed against the top bar, e.g. a select inside a popover of the bar. */
export function TopBarContextReset({ children }: { children: ReactNode }) {
    return <TopBarContext.Provider value={null}>{children}</TopBarContext.Provider>;
}

/**
 * Positioner props for a popup whose trigger is in the `TopBar`. The popups of the bar's controls have triggers of different heights, so
 * each opens the same distance below the bar's edge rather than below its trigger, and stays within the bar's horizontal edges.
 */
export function useTopBarPopupPositioning(trigger: Element | null, side: "top" | "bottom") {
    const barRef = useContext(TopBarContext);
    if (barRef == null || trigger == null || side !== "bottom") {
        return undefined;
    }
    return {
        anchor: {
            contextElement: trigger,
            getBoundingClientRect: () => {
                const triggerRect = trigger.getBoundingClientRect();
                const barRect = barRef.current?.getBoundingClientRect() ?? triggerRect;
                return new DOMRect(triggerRect.x, barRect.y, triggerRect.width, barRect.height);
            },
        },
        sideOffset: topBarPopupGap,
        collisionPadding: getBarCollisionPadding(barRef.current),
    };
}

function getBarCollisionPadding(bar: HTMLElement | null) {
    if (bar == null) {
        return popupCollisionPadding;
    }
    const barRect = bar.getBoundingClientRect();
    return {
        top: popupCollisionPadding,
        bottom: popupCollisionPadding,
        left: Math.max(barRect.left, popupCollisionPadding),
        right: Math.max(document.documentElement.clientWidth - barRect.right, popupCollisionPadding),
    };
}
