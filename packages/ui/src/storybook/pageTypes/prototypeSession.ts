import { createContext, type ReactNode, useContext } from "react";

import type { ScopeSwitcherProps } from "../../components/scopeSwitcher/ScopeSwitcher";
import type { StoryAssistantContext } from "../StoryAssistant";

export interface PrototypeSession {
    /** The user the top bar's user menu shows. */
    userName: string;
    userRole?: string;
    /** A notice above every page, e.g. that the signed-in user views the app as someone else. */
    banner?: ReactNode;
    /** The content scope the top bar's scope switcher shows and changes. */
    scope?: Pick<ScopeSwitcherProps, "dimensions" | "scopes" | "value" | "onChange"> & {
        /** Whether another scope replaces the open page, which then asks about its unsaved changes first. */
        replacesPage?: (value: string[], pageId: string) => boolean;
    };
    /** What the AI assistant knows; without it, the assistant shows the career portal's conversation. */
    assistant?: StoryAssistantContext;
}

/** Set by a prototype whose pages depend on who is signed in, e.g. one that can view the app as another user. */
export const PrototypeSessionContext = createContext<PrototypeSession | null>(null);

export function usePrototypeSession() {
    return useContext(PrototypeSessionContext);
}
