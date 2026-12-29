import { useState } from "react";

import { AssetSelectionDialog } from "../../../components/assetSelectionDialog/AssetSelectionDialog";
import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { Icon } from "../../../components/icon/Icon";
import { type Asset, assets } from "./cmsData";
import styles from "./cmsPrototype.module.scss";

const imageAssets = assets.filter((asset) => asset.type === "image");

/**
 * Chooses an image or a video from the assets, for a field of an editor.
 */
export function AssetDialog({
    open,
    onOpenChange,
    kind = "image",
    files: allFiles = imageAssets,
    value,
    onChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    kind?: "image" | "video";
    /** The files to choose from; without it, the sample images. */
    files?: Asset[];
    value: Asset | null;
    onChange: (asset: Asset) => void;
}) {
    const [selectedId, setSelectedId] = useState(value?.id);
    const [search, setSearch] = useState("");
    const query = search.trim().toLowerCase();
    const files = allFiles.filter((asset) => asset.name.toLowerCase().includes(query));
    const selected = allFiles.find((asset) => asset.id === selectedId);
    // The selected file, or else the first, is the list's one tab stop
    const tabStopId = files.some((asset) => asset.id === selectedId) ? selectedId : files[0]?.id;

    return (
        <AssetSelectionDialog
            open={open}
            onOpenChange={onOpenChange}
            title={kind === "image" ? "Choose an image" : "Choose a video"}
            description={`Only ${kind === "image" ? "images" : "MP4 and WebM videos"}. From the assets, shared by all scopes.`}
            toolbar={
                <FilterBar
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchKeyboardShortcut={false}
                    labels={{ search: `Search ${kind}s`, searchPlaceholder: `Search ${kind}s` }}
                />
            }
            status={selected != null ? `${selected.name} · ${selected.size}` : "Nothing selected"}
            chooseDisabled={selected == null}
            onChoose={() => {
                if (selected != null) {
                    onChange(selected);
                    onOpenChange(false);
                }
            }}
        >
            {files.length === 0 ? (
                <EmptyState
                    icon={<Icon name="search" />}
                    title={`Nothing found for “${search.trim()}”`}
                    description={`Searches the names of all ${kind}s.`}
                />
            ) : (
                <div role="listbox" aria-label={kind === "image" ? "Images" : "Videos"} className={styles.assetChoices}>
                    {files.map((asset) => (
                        <AssetThumbnail
                            key={asset.id}
                            role="option"
                            aria-selected={asset.id === selectedId}
                            aria-label={asset.name}
                            tabIndex={asset.id === tabStopId ? 0 : -1}
                            onFocus={() => setSelectedId(asset.id)}
                            onClick={() => setSelectedId(asset.id)}
                            type={kind}
                            src={asset.src}
                            badges={asset.badges}
                            duration={asset.duration}
                            title={asset.name}
                            meta={asset.size}
                            selected={asset.id === selectedId}
                            slotProps={{ badge: { tabIndex: -1 } }}
                        />
                    ))}
                </div>
            )}
        </AssetSelectionDialog>
    );
}
