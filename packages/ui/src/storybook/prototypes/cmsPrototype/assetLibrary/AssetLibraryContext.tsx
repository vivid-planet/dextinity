import type { SortingState } from "@tanstack/react-table";
import { createContext, type Dispatch, type PropsWithChildren, type ReactNode, type SetStateAction, useContext, useState } from "react";

import { ToastViewport } from "../../../../components/toast/ToastViewport";
import { type NewToast, useToasts } from "../../../../components/toast/useToasts";
import { useUndoToast } from "../../../../components/undoToast/useUndoToast";
import { applyScenario, getCopyId, lengthen, type Scenario } from "../../../scenario";
import { type AssetKind, type LibraryAsset, libraryAssets, type LibraryFolder, libraryFolders } from "./assetLibraryData";
import type { LibraryItem } from "./libraryView";

export type LibraryView = "tiles" | "list";
export type LibrarySortKey = "name" | "modified" | "size" | "kind";
export type SmartFilter = "unused" | "archived";

export function isLibrarySortKey(value: string): value is LibrarySortKey {
    return value === "name" || value === "modified" || value === "size" || value === "kind";
}

/** The column that `sorting` sorts the items by, and its direction. */
export function getLibrarySort(sorting: SortingState): { id: LibrarySortKey; desc: boolean } {
    const columnSort = sorting.at(0);
    return columnSort != null && isLibrarySortKey(columnSort.id) ? { id: columnSort.id, desc: columnSort.desc } : { id: "name", desc: false };
}

/** What the library shows; kept while the user visits an asset's detail page, so that "Assets" leads back to the same place. */
export interface LibraryLocation {
    folderId: string | null;
    view: LibraryView;
    tileSize: number;
    /** The column the items are sorted by, as the only entry. */
    sorting: SortingState;
    page: number;
    pageSize: number;
    kind: AssetKind | null;
    flat: boolean;
    smartFilter: SmartFilter | null;
    /** The folder to return to when the smart filter is switched off again. */
    folderBeforeSmartFilter: string | null;
    search: string;
}

export const initialLibraryLocation: LibraryLocation = {
    folderId: null,
    view: "tiles",
    tileSize: 168,
    sorting: [{ id: "name", desc: false }],
    page: 1,
    pageSize: 100,
    kind: null,
    flat: false,
    smartFilter: null,
    folderBeforeSmartFilter: null,
    search: "",
};

/** The files and folders, and where the library stands. */
export interface AssetLibraryStore {
    assets: LibraryAsset[];
    setAssets: Dispatch<SetStateAction<LibraryAsset[]>>;
    folders: LibraryFolder[];
    setFolders: Dispatch<SetStateAction<LibraryFolder[]>>;
    location: LibraryLocation;
    setLocation: Dispatch<SetStateAction<LibraryLocation>>;
}

/** "Copy to…" of files and folders, for a library whose assets go into other scopes. */
export interface CopyAssetsTo {
    disabled: boolean;
    disabledReason: string;
    /** `onCopied` runs once the copy is done, e.g. to clear the selection. */
    onCopy: (items: LibraryItem[], onCopied?: () => void) => void;
}

interface AssetLibraryOptions {
    /** The scope the assets belong to; without it, the library is global and applies to all scopes. */
    scopeLabel?: string;
    /** Shows the files and folders without the actions that change them. */
    readOnly?: boolean;
    /** Shown above the files, e.g. why they can't be changed. */
    notice?: ReactNode;
    copyTo?: CopyAssetsTo;
    /** Who uploads files. */
    userName?: string;
}

interface AssetLibraryState extends AssetLibraryStore, AssetLibraryOptions {
    addToast: (toast: NewToast) => string;
    undoToast: ReturnType<typeof useUndoToast>;
    updateAsset: (id: string, changes: Partial<LibraryAsset>) => void;
}

/** Why "Copy to…" is off for archived files. */
export const archivedCopyReason = "Archived files can’t be copied. Restore them first.";

const AssetLibraryContext = createContext<AssetLibraryState | null>(null);

/**
 * The assets and folders of the CMS prototype and where the library stands, shared by the library and the detail page. Holds the
 * toasts too, so that an undo toast stays when the page changes, e.g. after deleting an asset on its detail page.
 */
export function AssetLibraryProvider({
    children,
    initial,
    scenario = "default",
    store,
    addToast,
    ...options
}: PropsWithChildren<
    AssetLibraryOptions & {
        initial?: Partial<LibraryLocation>;
        scenario?: Scenario;
        /** The files, folders, and location, for a prototype that keeps them itself; without it, the CMS prototype's. */
        store?: AssetLibraryStore;
        /** Where the toasts go, for a prototype that shows them itself. */
        addToast?: AssetLibraryState["addToast"];
    }
>) {
    const [assets, setAssets] = useState(() =>
        applyScenario(libraryAssets, scenario, {
            copy: (asset, round) => ({ ...asset, id: getCopyId(asset.id, round), name: asset.name.replace(/(\.\w+)$/, `-${round + 1}$1`) }),
            stretch: (asset) => ({ ...asset, name: lengthen(asset.name) }),
        }),
    );
    const [folders, setFolders] = useState(() => (scenario === "empty" ? [] : libraryFolders));
    const [location, setLocation] = useState<LibraryLocation>({ ...initialLibraryLocation, ...initial });
    const { toasts, add, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast: addToast ?? add });
    const library: AssetLibraryStore = store ?? { assets, setAssets, folders, setFolders, location, setLocation };

    const updateAsset = (id: string, changes: Partial<LibraryAsset>) =>
        library.setAssets((current) => current.map((asset) => (asset.id === id ? { ...asset, ...changes } : asset)));

    return (
        <AssetLibraryContext.Provider value={{ ...options, ...library, addToast: addToast ?? add, undoToast, updateAsset }}>
            {children}
            {addToast == null && <ToastViewport toasts={toasts} onDismiss={dismiss} />}
        </AssetLibraryContext.Provider>
    );
}

export function useAssetLibrary() {
    const state = useContext(AssetLibraryContext);
    if (state == null) {
        throw new Error("useAssetLibrary needs an AssetLibraryProvider");
    }
    return state;
}
