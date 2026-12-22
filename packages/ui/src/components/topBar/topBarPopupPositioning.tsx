"use client";

import { createContext, type PropsWithChildren, useContext, useLayoutEffect, useState } from "react";

import { popupCollisionPadding } from "../../utils/popupCollisionPadding";

const topBarPopupGap = 8;

interface BarEdges {
    left: number;
    right: number;
}

interface TopBarContextValue {
    bar: HTMLElement;
    barEdges: BarEdges | undefined;
}

const TopBarContext = createContext<TopBarContextValue | null>(null);

function readBarEdges(bar: HTMLElement): BarEdges {
    const barRect = bar.getBoundingClientRect();
    return { left: barRect.left, right: document.documentElement.clientWidth - barRect.right };
}

/** Takes the bar element itself rather than a ref: the bar wraps the provider, so its ref isn't set yet when the provider's effects run. */
export function TopBarProvider({ bar, children }: PropsWithChildren<{ bar: HTMLElement | null }>) {
    const [barEdges, setBarEdges] = useState<BarEdges>();

    // The bar moves without rerendering its popups, e.g. when the window crosses a breakpoint of the navigation
    useLayoutEffect(() => {
        if (bar == null) {
            return;
        }
        const updateBarEdges = () =>
            setBarEdges((current) => {
                const next = readBarEdges(bar);
                return current?.left === next.left && current.right === next.right ? current : next;
            });
        updateBarEdges();
        const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(updateBarEdges);
        observer?.observe(bar);
        window.addEventListener("resize", updateBarEdges);
        return () => {
            observer?.disconnect();
            window.removeEventListener("resize", updateBarEdges);
        };
    }, [bar]);

    return <TopBarContext.Provider value={bar == null ? null : { bar, barEdges }}>{children}</TopBarContext.Provider>;
}

/** Keeps the content of a popup from being placed against the top bar, e.g. a select inside a popover of the bar. */
export function TopBarContextReset({ children }: PropsWithChildren) {
    return <TopBarContext.Provider value={null}>{children}</TopBarContext.Provider>;
}

/**
 * Positioner props for a popup whose trigger is in the `TopBar`. The popups of the bar's controls have triggers of different heights, so
 * each opens the same distance below the bar's edge rather than below its trigger, and stays within the bar's horizontal edges.
 */
export function useTopBarPopupPositioning(trigger: Element | null, side: "top" | "bottom") {
    const topBar = useContext(TopBarContext);
    if (topBar == null || trigger == null || side !== "bottom") {
        return undefined;
    }
    const { bar, barEdges } = topBar;
    return {
        anchor: {
            contextElement: trigger,
            getBoundingClientRect: () => {
                const triggerRect = trigger.getBoundingClientRect();
                const barRect = bar.getBoundingClientRect();
                return new DOMRect(triggerRect.x, barRect.y, triggerRect.width, barRect.height);
            },
        },
        sideOffset: topBarPopupGap,
        collisionPadding:
            barEdges == null
                ? popupCollisionPadding
                : {
                      top: popupCollisionPadding,
                      bottom: popupCollisionPadding,
                      left: Math.max(barEdges.left, popupCollisionPadding),
                      right: Math.max(barEdges.right, popupCollisionPadding),
                  },
    };
}
