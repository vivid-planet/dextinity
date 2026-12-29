import { type DragEvent, type KeyboardEvent, useRef, useState } from "react";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { Input } from "../../../components/input/Input";
import { Link } from "../../../components/link/Link";
import { useAssetLibrary } from "./assetLibrary/AssetLibraryContext";
import { getDescendantFolderIds, getFolder, type LibraryAsset, type LibraryFolder } from "./assetLibrary/assetLibraryData";
import { getRelativePath } from "./assetLibrary/libraryView";
import { blockTypeDragFormat } from "./BlockGallery";
import styles from "./cmsPrototype.module.scss";
import { findNeighbor } from "./findNeighbor";

function byName(first: { name: string }, second: { name: string }) {
    return first.name.localeCompare(second.name, "en", { numeric: true });
}

interface AssetBrowserProps {
    /** What a click on an image does, e.g. "Add an image block after “Heading”". */
    actionHint: string;
    onSelect: (asset: LibraryAsset) => void;
    /** Called while an image is dragged, to show where it can be dropped. */
    onDragAssetChange: (asset: LibraryAsset | null) => void;
}

/**
 * The images of the asset library for the page editor: by folder or, with a search, from all folders. An image is added with a click or
 * dragged to its place; everything else is done in the library itself.
 */
export function AssetBrowser({ actionHint, onSelect, onDragAssetChange }: AssetBrowserProps) {
    const { assets, folders } = useAssetLibrary();
    const [query, setQuery] = useState("");
    const [folderId, setFolderId] = useState<string | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const images = assets.filter((asset) => asset.kind === "image" && !asset.archived);
    const term = query.trim().toLowerCase();
    const isSearching = term !== "";
    const folder = getFolder(folders, folderId);

    const countImages = ({ id }: LibraryFolder) => {
        const ids = [id, ...getDescendantFolderIds(folders, id)];
        return images.filter((asset) => ids.includes(asset.folderId)).length;
    };
    // A folder without images would be a dead end
    const shownFolders = folders
        .filter((candidate) => (isSearching ? candidate.name.toLowerCase().includes(term) : candidate.parentId === (folder?.id ?? null)))
        .map((candidate) => ({ folder: candidate, count: countImages(candidate) }))
        .filter(({ count }) => count > 0)
        .sort((first, second) => byName(first.folder, second.folder));
    const shownImages = images
        .filter((asset) => (isSearching ? `${asset.name} ${asset.alt}`.toLowerCase().includes(term) : asset.folderId === folder?.id))
        .sort(byName);

    function openFolder(id: string | null) {
        setFolderId(id);
        setQuery("");
        // The clicked folder is gone, so the focus goes to the first item of the opened one
        requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[data-asset-item]")?.focus());
    }

    function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const { target, key } = event;
        if (!(target instanceof HTMLElement)) {
            return;
        }
        const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-asset-item]") ?? [])];
        const search = rootRef.current?.querySelector<HTMLElement>("input[type='search']");
        if (target === search && key === "ArrowDown") {
            event.preventDefault();
            items.at(0)?.focus();
        } else if (items.includes(target)) {
            if (key.startsWith("Arrow")) {
                event.preventDefault();
                const neighbor = findNeighbor(items, target, key) ?? (key === "ArrowUp" ? search : undefined);
                neighbor?.focus();
            } else if ((key === "Enter" || key === " ") && !(target instanceof HTMLButtonElement)) {
                event.preventDefault();
                target.click();
            }
        }
    }

    return (
        <div ref={rootRef} className={styles.assetBrowser} onKeyDown={onKeyDown}>
            <Input
                type="search"
                aria-label="Search images"
                placeholder="Search all images"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                startAdornment={<Icon name="search" />}
            />
            {!isSearching && folder != null && (
                <button type="button" className={styles.assetFolderBack} data-asset-item onClick={() => openFolder(folder.parentId)}>
                    <Icon name="chevron-left" />
                    <span>
                        <strong>{folder.name}</strong>
                        <span>{getFolder(folders, folder.parentId)?.name ?? "Assets"}</span>
                    </span>
                </button>
            )}
            {shownFolders.length > 0 && (
                <ul className={styles.assetFolders} aria-label="Folders">
                    {shownFolders.map(({ folder: shownFolder, count }) => (
                        <li key={shownFolder.id}>
                            <button type="button" className={styles.assetFolder} data-asset-item onClick={() => openFolder(shownFolder.id)}>
                                <Icon name="folder" />
                                <span>
                                    <strong>{shownFolder.name}</strong>
                                    <span>{count === 1 ? "1 image" : `${count} images`}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {shownImages.length > 0 && (
                <ul className={styles.assetImages} aria-label="Images">
                    {shownImages.map((asset) => (
                        <li key={asset.id}>
                            <AssetThumbnail
                                role="button"
                                tabIndex={0}
                                data-asset-item=""
                                type="image"
                                src={asset.src}
                                focalPoint={asset.focalPoint}
                                badges={asset.alt.trim() === "" ? ["missingAlt"] : undefined}
                                aria-label={asset.name}
                                title={<span title={`${asset.name} · ${actionHint}`}>{asset.name}</span>}
                                meta={isSearching ? getRelativePath(folders, asset.folderId, null) : undefined}
                                draggable
                                onDragStart={(event: DragEvent) => {
                                    event.dataTransfer.setData(blockTypeDragFormat, "image");
                                    event.dataTransfer.effectAllowed = "copy";
                                    onDragAssetChange(asset);
                                }}
                                onDragEnd={() => onDragAssetChange(null)}
                                onClick={() => onSelect(asset)}
                                slotProps={{ badge: { tabIndex: -1 } }}
                            />
                        </li>
                    ))}
                </ul>
            )}
            {shownFolders.length === 0 && shownImages.length === 0 && (
                <EmptyState
                    icon={<Icon name={isSearching ? "search" : "image"} />}
                    title={isSearching ? `No image matches “${query.trim()}”` : "No images here"}
                    description={isSearching ? "Searches the names and alt texts in all folders." : undefined}
                />
            )}
            <Link href="#assets" className={styles.assetLibraryLink}>
                Upload and manage in Assets
            </Link>
        </div>
    );
}
