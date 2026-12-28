import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import { useAssetLibrary } from "./AssetLibraryContext";
import { getDescendantFolderIds, type LibraryAsset, type LibraryFolder, today } from "./assetLibraryData";
import { fileItemId, type LibraryItem } from "./libraryView";

function describeCount(items: LibraryItem[], verb: string) {
    if (items.length === 1) {
        const item = items[0];
        return `“${item.type === "folder" ? item.folder.name : item.asset.name}” ${verb}`;
    }
    return `${items.length} items ${verb}`;
}

/**
 * The actions on items of the library, shared by the context menu, the bulk action bar, and drag and drop. Moving, archiving, and
 * deleting run right away and offer Undo.
 */
export function useLibraryActions() {
    const { assets, setAssets, folders, setFolders, setLocation, addToast, undoToast } = useAssetLibrary();
    const prototype = usePrototypeNavigation();

    function openFolder(folderId: string | null) {
        setLocation((current) => ({ ...current, folderId, flat: false, smartFilter: null, search: "", page: 1 }));
    }

    function open(item: LibraryItem) {
        if (item.type === "folder") {
            openFolder(item.folder.id);
        } else {
            prototype?.navigate(`assets/${item.asset.id}`);
        }
    }

    function rename(item: LibraryItem, name: string) {
        const trimmed = name.trim();
        if (trimmed === "") {
            return;
        }
        if (item.type === "folder") {
            setFolders((current) => current.map((folder) => (folder.id === item.folder.id ? { ...folder, name: trimmed } : folder)));
        } else {
            setAssets((current) => current.map((asset) => (asset.id === item.asset.id ? { ...asset, name: trimmed } : asset)));
        }
    }

    function duplicate(items: LibraryItem[]) {
        const copies: LibraryAsset[] = items.flatMap((item) => {
            if (item.type !== "file") {
                return [];
            }
            const { asset } = item;
            const dot = asset.name.lastIndexOf(".");
            const name = dot > 0 ? `${asset.name.slice(0, dot)} copy${asset.name.slice(dot)}` : `${asset.name} copy`;
            return [{ ...asset, id: `${asset.id}-copy-${Date.now()}`, name, usages: [] }];
        });
        setAssets((current) => [...current, ...copies]);
        addToast({ message: copies.length === 1 ? `“${copies[0].name}” created` : `${copies.length} copies created` });
        return copies.map((copy) => fileItemId(copy.id));
    }

    /** Whether the items may go into the folder: not into itself or one of its subfolders. */
    function canMove(items: LibraryItem[], targetFolderId: string | null) {
        return items.every((item) => {
            if (item.type === "file") {
                return targetFolderId != null && item.asset.folderId !== targetFolderId;
            }
            const { id, parentId } = item.folder;
            return id !== targetFolderId && parentId !== targetFolderId && !getDescendantFolderIds(folders, id).includes(targetFolderId ?? "");
        });
    }

    function move(items: LibraryItem[], targetFolderId: string | null, targetName: string) {
        if (!canMove(items, targetFolderId)) {
            return;
        }
        const previousFolderIds = new Map(items.flatMap((item) => (item.type === "file" ? [[item.asset.id, item.asset.folderId]] : [])));
        const previousParentIds = new Map(items.flatMap((item) => (item.type === "folder" ? [[item.folder.id, item.folder.parentId]] : [])));
        undoToast.perform({
            run: () => {
                if (targetFolderId != null) {
                    setAssets((current) =>
                        current.map((asset) => (previousFolderIds.has(asset.id) ? { ...asset, folderId: targetFolderId } : asset)),
                    );
                }
                setFolders((current) =>
                    current.map((folder) => (previousParentIds.has(folder.id) ? { ...folder, parentId: targetFolderId } : folder)),
                );
            },
            undo: () => {
                setAssets((current) =>
                    current.map((asset) =>
                        previousFolderIds.has(asset.id) ? { ...asset, folderId: previousFolderIds.get(asset.id) ?? asset.folderId } : asset,
                    ),
                );
                setFolders((current) =>
                    current.map((folder) =>
                        previousParentIds.has(folder.id) ? { ...folder, parentId: previousParentIds.get(folder.id) ?? null } : folder,
                    ),
                );
            },
            message: `${describeCount(items, "moved")} to “${targetName}”`,
        });
    }

    function download(items: LibraryItem[]) {
        addToast({ message: items.length === 1 ? "Download started" : `Download of ${items.length} items started`, color: "info" });
    }

    function setArchived(items: LibraryItem[], archived: boolean) {
        const previousArchived = new Map(items.flatMap((item) => (item.type === "file" ? [[item.asset.id, item.asset.archived]] : [])));
        undoToast.perform({
            run: () => setAssets((current) => current.map((asset) => (previousArchived.has(asset.id) ? { ...asset, archived } : asset))),
            undo: () =>
                setAssets((current) =>
                    current.map((asset) =>
                        previousArchived.has(asset.id) ? { ...asset, archived: previousArchived.get(asset.id) ?? asset.archived } : asset,
                    ),
                ),
            message: describeCount(items, archived ? "archived" : "restored"),
        });
    }

    function remove(items: LibraryItem[], onRemoved?: () => void) {
        const fileIds = items.flatMap((item) => (item.type === "file" ? [item.asset.id] : []));
        const folderIds = items.flatMap((item) =>
            item.type === "folder" ? [item.folder.id, ...getDescendantFolderIds(folders, item.folder.id)] : [],
        );
        const removedAssets = assets.filter((asset) => fileIds.includes(asset.id) || folderIds.includes(asset.folderId));
        const removedFolders = folders.filter((folder) => folderIds.includes(folder.id));
        const removedAssetIds = removedAssets.map((asset) => asset.id);
        const used = removedAssets.find((asset) => asset.usages.length > 0);
        if (used) {
            undoToast.block(`“${used.name}” is still used ${used.usages.length}× and was not deleted`);
            return;
        }
        undoToast.perform({
            run: () => {
                setAssets((current) => current.filter((asset) => !removedAssetIds.includes(asset.id)));
                setFolders((current) => current.filter((folder) => !folderIds.includes(folder.id)));
                onRemoved?.();
            },
            undo: () => {
                setAssets((current) => [...current, ...removedAssets]);
                setFolders((current) => [...current, ...removedFolders]);
            },
            message: describeCount(items, "deleted"),
        });
    }

    /** Returns the new folder's id. */
    function createFolder(parentId: string | null, name = "New folder") {
        const folder: LibraryFolder = { id: `folder-${Date.now()}`, name, parentId, modified: today };
        setFolders((current) => [...current, folder]);
        return folder.id;
    }

    return { open, openFolder, rename, duplicate, canMove, move, download, setArchived, remove, createFolder };
}
