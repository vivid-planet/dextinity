import { createContext, type ReactNode, useContext } from "react";

import type { SideNavGroup } from "../../components/sideNav/SideNav";
import type { FlowEdgeKind } from "../prototypes/workbenchStorage";

/** Asks before the prototype leaves a page, e.g. with unsaved changes; `leave` goes on to the page the user chose. */
export type LeaveGuard = (leave: () => void) => void;

export interface PrototypeUser {
    name: string;
    role: string;
}

export interface PrototypeNavigation {
    /** Opens a page, e.g. `job-ads`: from a link on the page, or with `via` `navigation` from the app's navigation. */
    navigate: (id: string, via?: FlowEdgeKind) => void;
    /** The navigation shows only icons; kept across pages, as in the app. */
    navCollapsed: boolean;
    onNavCollapsedChange: (collapsed: boolean) => void;
    /** The AI assistant is open; kept across pages, as in the app. */
    assistantOpen?: boolean;
    onAssistantOpenChange?: (open: boolean) => void;
    /** The prototype's own navigation; without it, `PageTypeShell` shows the career portal's. */
    navGroups?: SideNavGroup[];
    /** The prototype's own scope switcher in the top bar, e.g. one whose scope changes the content; without it, the sample one. */
    scopeSwitcher?: ReactNode;
    /** Who is signed in, in the top bar's user menu, for a prototype that switches between users; without it, the sample user. */
    user?: PrototypeUser;
    /** Sets the guard asked before leaving the current page, `null` to leave freely. Ends with the page. */
    setLeaveGuard?: (guard: LeaveGuard | null) => void;
    /** Runs what replaces the current page without opening another one, e.g. a change of the scope, once the page's guard lets it. */
    leave?: (run: () => void) => void;
}

/**
 * Set by a prototype around the page types it shows, so that the navigation of `PageTypeShell` opens other pages instead of only
 * marking its entry.
 */
export const PrototypeNavigationContext = createContext<PrototypeNavigation | null>(null);

export function usePrototypeNavigation() {
    return useContext(PrototypeNavigationContext);
}
