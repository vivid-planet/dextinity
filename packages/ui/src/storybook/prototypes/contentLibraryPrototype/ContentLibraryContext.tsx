import { createContext, type PropsWithChildren, type SetStateAction, useContext, useMemo, useState } from "react";

import type { PrototypeUser } from "../../pageTypes/prototypeNavigation";
import { type AssetLibraryStore, initialLibraryLocation, type LibraryLocation } from "../cmsPrototype/assetLibrary/AssetLibraryContext";
import type { SitePage } from "../cmsPrototype/cmsData";
import { type CmsSite, CmsSiteContext, type Redirect } from "../cmsPrototype/CmsSiteContext";
import {
    getAssetUsages,
    getEditorContent,
    getInitialContent,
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
    /** What the user sees of each scope: editors see only the published pages of the library, and their assets. */
    content: Record<string, ScopeContent>;
    /** The assets of the current scope, for the CMS's asset library. */
    assetStore: AssetLibraryStore;
    /** Where the asset library of a scope stands, e.g. to open the folder of a copy. */
    setAssetLocation: (scopeId: string, location: LibraryLocation) => void;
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

function applyUpdate<T>(update: SetStateAction<T>, current: T): T {
    return typeof update === "function" ? (update as (current: T) => T)(current) : update;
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
    const [assetLocations, setAssetLocations] = useState<Record<string, LibraryLocation>>({});
    const [initialPages] = useState(() => content[scopeId].pages);
    const role = roleSetting.useValue();
    const writableScopes = writableScopesSetting.useValue();
    const failCopies = copyResultSetting.useValue() === "error";
    const [highlightedBlockId, setHighlightedBlockId] = useState<string | null>(null);
    const [highlightedPageId, setHighlightedPageId] = useState<string | null>(null);

    const visibleContent = useMemo(
        () => (role === "libraryAdmin" ? content : { ...content, [libraryScopeId]: getEditorContent(content[libraryScopeId]) }),
        [content, role],
    );
    const scopeContent = visibleContent[scopeId];
    const isReadOnly = scopeId === libraryScopeId && role === "editor";
    const assets = useMemo(() => {
        const usages = getAssetUsages(scopeContent.pages);
        // An archived asset stays on the published pages that show it, but editors can't choose it from the library anymore
        return scopeContent.assets
            .filter((asset) => !isReadOnly || !asset.archived)
            .map((asset) => ({ ...asset, usages: usages.get(asset.id) ?? [] }));
    }, [scopeContent, isReadOnly]);

    /** The location without what the user doesn't see, e.g. after a change of the role. */
    function getVisibleLocation(location: LibraryLocation = initialLibraryLocation): LibraryLocation {
        const isFolderVisible = scopeContent.folders.some((folder) => folder.id === location.folderId);
        return { ...location, folderId: isFolderVisible ? location.folderId : null, smartFilter: isReadOnly ? null : location.smartFilter };
    }

    function updateScope(update: (scopeContent: ScopeContent) => Partial<ScopeContent>) {
        setContent((current) => ({ ...current, [scopeId]: { ...current[scopeId], ...update(current[scopeId]) } }));
    }

    const assetStore: AssetLibraryStore = {
        assets,
        setAssets: (update) => updateScope((current) => ({ assets: applyUpdate(update, current.assets) })),
        folders: scopeContent.folders,
        setFolders: (update) => updateScope((current) => ({ folders: applyUpdate(update, current.folders) })),
        location: getVisibleLocation(assetLocations[scopeId]),
        setLocation: (update) =>
            setAssetLocations((current) => ({ ...current, [scopeId]: applyUpdate(update, getVisibleLocation(current[scopeId])) })),
    };

    // Lets the CMS's page tree edit the pages of the current scope
    const site: CmsSite = {
        pages: scopeContent.pages,
        initialPages,
        setPages: (update) => updateScope((current) => ({ pages: toContentPages(applyUpdate<SitePage[]>(update, current.pages)) })),
        redirects: redirects[scopeId] ?? [],
        setRedirects: (update) => setRedirects((current) => ({ ...current, [scopeId]: applyUpdate(update, current[scopeId] ?? []) })),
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
                assetStore,
                setAssetLocation: (changedScopeId, location) => setAssetLocations((current) => ({ ...current, [changedScopeId]: location })),
                setScopeContent: (changedScopeId, changedContent) => setContent((current) => ({ ...current, [changedScopeId]: changedContent })),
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
