import { createContext, type PropsWithChildren, useContext, useMemo, useState } from "react";

import type { PrototypeUser } from "../../pageTypes/prototypeNavigation";
import type { SitePage } from "../cmsPrototype/cmsData";
import { type CmsSite, CmsSiteContext, type Redirect } from "../cmsPrototype/CmsSiteContext";
import {
    getInitialContent,
    getPublishedPages,
    getWritableScopeIds,
    libraryScopeId,
    type Role,
    type ScopeContent,
    toContentPages,
} from "./contentLibraryData";
import { copyResultSetting, roleSetting, roleTitles, writableScopesSetting } from "./contentLibraryOptions";

/** The cases of the concept, as Storybook's toolbar sets them: the role, and how many scopes the editor may write to. */
export interface ContentLibrarySettings {
    role: Role;
    /** The next copy fails, to show the error. */
    failCopies: boolean;
}

/** Each role is another person, so that the user menu shows whose view it is. */
const userNames: Record<Role, string> = { editor: "Max Mustermann", libraryAdmin: "Anna Klein" };

interface ContentLibraryState {
    /** Who is signed in, by the role. */
    user: PrototypeUser;
    scopeId: string;
    /** Opens another scope, as the scope switcher does. */
    setScopeId: (scopeId: string) => void;
    /** The regular scope the user came from, preselected as the destination of a copy. */
    lastRegularScopeId: string;
    recentScopeIds: string[];
    /** What the user sees of each scope: editors see only the published pages of the library. */
    content: Record<string, ScopeContent>;
    setScopeContent: (scopeId: string, content: ScopeContent) => void;
    settings: ContentLibrarySettings;
    writableScopeIds: string[];
    /** The block to show selected when its page opens, e.g. one just copied. */
    highlightedBlockId: string | null;
    setHighlightedBlockId: (blockId: string | null) => void;
    /** The page to show selected when the page tree opens, e.g. the first of several just copied. */
    highlightedPageId: string | null;
    setHighlightedPageId: (pageId: string | null) => void;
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
    const [redirects, setRedirects] = useState<Record<string, Redirect[]>>({});
    const [initialPages] = useState(() => content[scopeId].pages);
    const role = roleSetting.useValue();
    const writableScopes = writableScopesSetting.useValue();
    const failCopies = copyResultSetting.useValue() === "error";
    const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
    const [highlightedPageId, setHighlightedPageId] = useState<string | null>(null);

    const visibleContent = useMemo(
        () =>
            role === "libraryAdmin"
                ? content
                : { ...content, [libraryScopeId]: { ...content[libraryScopeId], pages: getPublishedPages(content[libraryScopeId].pages) } },
        [content, role],
    );

    // Lets the CMS's page tree edit the pages of the current scope
    const site: CmsSite = {
        pages: visibleContent[scopeId].pages,
        initialPages,
        setPages: (update) =>
            setContent((current) => {
                const { pages } = current[scopeId];
                const nextPages: SitePage[] = typeof update === "function" ? update(pages) : update;
                return { ...current, [scopeId]: { ...current[scopeId], pages: toContentPages(nextPages) } };
            }),
        redirects: redirects[scopeId] ?? [],
        setRedirects: (update) =>
            setRedirects((current) => ({
                ...current,
                [scopeId]: typeof update === "function" ? update(current[scopeId] ?? []) : update,
            })),
    };

    function setScopeId(nextScopeId: string) {
        setScopeIdState(nextScopeId);
        if (nextScopeId !== libraryScopeId) {
            setLastRegularScopeId(nextScopeId);
        }
        setRecentScopeIds((ids) => [nextScopeId, ...ids.filter((id) => id !== nextScopeId)].slice(0, 4));
    }

    return (
        <ContentLibraryContext.Provider
            value={{
                user: { name: userNames[role], role: roleTitles[role] },
                scopeId,
                setScopeId,
                lastRegularScopeId,
                recentScopeIds,
                content: visibleContent,
                setScopeContent: (changedScopeId, scopeContent) => setContent((current) => ({ ...current, [changedScopeId]: scopeContent })),
                settings: { role, failCopies },
                writableScopeIds: getWritableScopeIds(writableScopes),
                highlightedBlockId,
                setHighlightedBlockId,
                highlightedPageId,
                setHighlightedPageId,
            }}
        >
            <CmsSiteContext.Provider value={site}>{children}</CmsSiteContext.Provider>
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
