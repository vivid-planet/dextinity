import { useState } from "react";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { type Asset, assets } from "./cmsData";
import styles from "./cmsPrototype.module.scss";

const imageAssets = assets.filter((asset) => asset.type === "image");

/**
 * Chooses an image from the assets, for an image field of an editor.
 */
export function AssetDialog({
    open,
    onOpenChange,
    value,
    onChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    value: Asset | null;
    onChange: (asset: Asset) => void;
}) {
    const [selectedId, setSelectedId] = useState(value?.id);
    // An image from the asset library isn't one of the sample images
    const files = value != null && !imageAssets.includes(value) ? [value, ...imageAssets] : imageAssets;
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title="Choose an image"
            description="From the assets, shared by all scopes."
            size="large"
            footer={
                <>
                    <Button variant="outlined" color="secondary" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        disabled={selectedId == null}
                        onClick={() => {
                            const asset = files.find((candidate) => candidate.id === selectedId);
                            if (asset) {
                                onChange(asset);
                            }
                            onOpenChange(false);
                        }}
                    >
                        Choose
                    </Button>
                </>
            }
        >
            <ul className={styles.assetChoices}>
                {files.map((asset) => (
                    <li key={asset.id}>
                        <button
                            type="button"
                            className={styles.assetChoice}
                            aria-pressed={selectedId === asset.id}
                            onClick={() => setSelectedId(asset.id)}
                            onDoubleClick={() => {
                                onChange(asset);
                                onOpenChange(false);
                            }}
                        >
                            <AssetThumbnail
                                type="image"
                                src={asset.src}
                                badges={asset.badges}
                                title={asset.name}
                                meta={asset.size}
                                selected={selectedId === asset.id}
                            />
                        </button>
                    </li>
                ))}
            </ul>
        </Dialog>
    );
}
