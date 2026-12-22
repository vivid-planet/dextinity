import { createContext, type PropsWithChildren, type SetStateAction, useContext, useState } from "react";

import { getInitialContent, getWritableScopeIds, libraryScopeId, type Role, type ScopeContent } from "./contentLibraryData";
import { copyResultSetting, roleSetting, writableScopesSetting } from "./contentLibraryOptions";

/** The cases of the concept, as the Workbench's Options menu sets them: the role, and how many scopes the editor may write to. */
interface ContentLibrarySettings {
    role: Role;
    /** The next copy fails, to show the error. */
    failCopies: boolean;
}

interface ContentLibraryState {
    scopeId: string;
    /** Opens another scope, as the scope switcher does; its asset library opens in the folder given, e.g. of assets just copied. */
    setScopeId: (scopeId: string, options?: { assetFolderId?: string | null }) => void;
    /** The folder the current scope's asset library opens in. */
    assetFolderId: string | null;
    /** The regular scope the user came from, preselected as the destination of a copy. */
    lastRegularScopeId: string;
    recentScopeIds: string[];
    content: Record<string, ScopeContent>;
    setScopeContent: (scopeId: string, content: ScopeContent) => void;
    /** Changes a part of the current scope's content, as the CMS's page tree and asset library do with their own state. */
    updateCurrentScope: <Key extends keyof ScopeContent>(key: Key, action: SetStateAction<ScopeContent[Key]>) => void;
    settings: ContentLibrarySettings;
    writableScopeIds: string[];
    /** The block to show selected when its page opens, e.g. one just copied. */
    highlightedBlockId: string | null;
    setHighlightedBlockId: (blockId: string | null) => void;
}

const ContentLibraryContext = createContext<ContentLibraryState | null>(null);

/**
 * Keeps the content of every scope while the prototype runs, so that a page copied from the library is in the destination's page tree,
 * and its assets in the destination's asset folders.
 */
export function ContentLibraryProvider({ children }: PropsWithChildren) {
    const [scopeId, setScopeIdState] = useState(libraryScopeId);
    const [lastRegularScopeId, setLastRegularScopeId] = useState("at-de");
    const [recentScopeIds, setRecentScopeIds] = useState(["at-de", libraryScopeId]);
    const [content, setContent] = useState(getInitialContent);
    const role = roleSetting.useValue();
    const writableScopes = writableScopesSetting.useValue();
    const failCopies = copyResultSetting.useValue() === "error";
    const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
    const [assetFolderId, setAssetFolderId] = useState<string | null>(null);

    function setScopeId(nextScopeId: string, { assetFolderId: nextAssetFolderId = null }: { assetFolderId?: string | null } = {}) {
        setScopeIdState(nextScopeId);
        setAssetFolderId(nextAssetFolderId);
        if (nextScopeId !== libraryScopeId) {
            setLastRegularScopeId(nextScopeId);
        }
        setRecentScopeIds((ids) => [nextScopeId, ...ids.filter((id) => id !== nextScopeId)].slice(0, 4));
    }

    return (
        <ContentLibraryContext.Provider
            value={{
                scopeId,
                setScopeId,
                assetFolderId,
                lastRegularScopeId,
                recentScopeIds,
                content,
                setScopeContent: (changedScopeId, scopeContent) => setContent((current) => ({ ...current, [changedScopeId]: scopeContent })),
                updateCurrentScope: (key, action) =>
                    setContent((current) => {
                        const scopeContent = current[scopeId];
                        const value = typeof action === "function" ? action(scopeContent[key]) : action;
                        return { ...current, [scopeId]: { ...scopeContent, [key]: value } };
                    }),
                settings: { role, failCopies },
                writableScopeIds: getWritableScopeIds(writableScopes),
                highlightedBlockId,
                setHighlightedBlockId,
            }}
        >
            {children}
        </ContentLibraryContext.Provider>
    );
}

export function useContentLibrary() {
    const state = useContext(ContentLibraryContext);
    if (state == null) {
        throw new Error("useContentLibrary needs a ContentLibraryProvider around it.");
    }
    return state;
}
