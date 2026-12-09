import { createContext, type ReactNode, useContext } from "react";

import type { ScopeSwitcherDimension } from "../../components/scopeSwitcher/ScopeSwitcher";

export interface PrototypeSession {
    /** The user the top bar's user menu shows. */
    userName: string;
    userRole?: string;
    /** A notice above every page, e.g. that the signed-in user views the app as someone else. */
    banner?: ReactNode;
    /** The layers of the content scope the top bar's scope switcher shows, with the scope it starts in. */
    scope?: { dimensions: ScopeSwitcherDimension[]; initialValue: string[] };
}

/** Set by a prototype whose pages depend on who is signed in, e.g. one that can view the app as another user. */
export const PrototypeSessionContext = createContext<PrototypeSession | null>(null);

export function usePrototypeSession() {
    return useContext(PrototypeSessionContext);
}
