import { createContext, type ReactNode, useContext } from "react";

export interface PrototypeSession {
    /** The user the top bar's user menu shows. */
    userName: string;
    userRole?: string;
    /** A notice above every page, e.g. that the signed-in user views the app as someone else. */
    banner?: ReactNode;
}

/** Set by a prototype whose pages depend on who is signed in, e.g. one that can view the app as another user. */
export const PrototypeSessionContext = createContext<PrototypeSession | null>(null);

export function usePrototypeSession() {
    return useContext(PrototypeSessionContext);
}
