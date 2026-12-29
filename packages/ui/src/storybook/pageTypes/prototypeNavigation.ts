import { createContext, useContext } from "react";

import type { SideNavGroup } from "../../components/sideNav/SideNav";
import type { FlowEdgeKind } from "../prototypes/workbenchStorage";

/** Asks before the prototype leaves a page, e.g. with unsaved changes; `leave` goes on to the page the user chose. */
export type LeaveGuard = (leave: () => void) => void;

export interface PrototypeNavigation {
    /** Opens a page, e.g. `job-ads`: from a link on the page, or with `via` `navigation` from the app's navigation. */
    navigate: (id: string, via?: FlowEdgeKind) => void;
    /** The navigation shows only icons; kept across pages, as in the app. */
    navCollapsed: boolean;
    onNavCollapsedChange: (collapsed: boolean) => void;
    /** The AI assistant is open; kept across pages, as in the app. */
    assistantOpen?: boolean;
    onAssistantOpenChange?: (open: boolean) => void;
    /** The scope switcher is open; kept while its choice replaces the page, e.g. because the user has no access to it there. */
    scopeSwitcherOpen?: boolean;
    onScopeSwitcherOpenChange?: (open: boolean) => void;
    /** The prototype's own navigation; without it, `PageTypeShell` shows the career portal's. */
    navGroups?: SideNavGroup[];
    /** Sets the guard asked before leaving the current page, `null` to leave freely. Ends with the page. */
    setLeaveGuard?: (guard: LeaveGuard | null) => void;
    /** Goes on with something that ends the current page's work, after asking its guard. */
    confirmLeave?: (leave: () => void) => void;
}

/**
 * Set by a prototype around the page types it shows, so that the navigation of `PageTypeShell` opens other pages instead of only
 * marking its entry.
 */
export const PrototypeNavigationContext = createContext<PrototypeNavigation | null>(null);

export function usePrototypeNavigation() {
    return useContext(PrototypeNavigationContext);
}
