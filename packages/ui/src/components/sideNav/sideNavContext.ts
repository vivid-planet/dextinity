"use client";

import { createContext, useContext } from "react";

/**
 * What the `SideNav` tells the parts placed in it, so they follow its state without extra props.
 */
export interface SideNavContextValue {
    /** The navigation shows only icons. */
    collapsed: boolean;
}

export const SideNavContext = createContext<SideNavContextValue | null>(null);

export function useSideNavContext() {
    return useContext(SideNavContext);
}
