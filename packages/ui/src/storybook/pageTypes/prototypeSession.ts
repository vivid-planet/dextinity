import { createContext, type ReactNode, useContext } from "react";

import type { IconName } from "../../components/icon/iconRegistry";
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
    /** The page with the user's account, which the user menu links to, e.g. `account`; its sections are `account/<section>`. */
    accountPageId?: string;
    /** The app's own entries of the user menu, each leading to a section of the account page, e.g. the MCP connections. */
    userMenuLinks?: { label: string; icon: IconName; pageId: string }[];
}

/** Set by a prototype whose pages depend on who is signed in, e.g. one that can view the app as another user. */
export const PrototypeSessionContext = createContext<PrototypeSession | null>(null);

export function usePrototypeSession() {
    return useContext(PrototypeSessionContext);
}
