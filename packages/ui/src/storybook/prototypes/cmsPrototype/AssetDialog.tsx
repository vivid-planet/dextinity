import { useState } from "react";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { type Asset, assets } from "./cmsData";
import styles from "./cmsPrototype.module.scss";

const kinds = {
    image: { title: "Choose an image", description: "Images" },
    video: { title: "Choose a video", description: "MP4 and WebM videos" },
    file: { title: "Choose a file", description: "Files of any kind" },
};

const imageAssets = assets.filter((asset) => asset.type === "image");

/**
 * Chooses an image, a video, or any file from the assets, for a field of an editor.
 */
export function AssetDialog({
    open,
    onOpenChange,
    kind = "image",
    files = imageAssets,
    value,
    onChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    kind?: keyof typeof kinds;
    /** The files to choose from; without it, the sample images. */
    files?: Asset[];
    value: Asset | null;
    onChange: (asset: Asset) => void;
}) {
    const [selectedId, setSelectedId] = useState(value?.id);
    return (
        <Dialog
            open={open}
            onOpenChange={onOpenChange}
            title={kinds[kind].title}
            description={`${kinds[kind].description} from the assets, shared by all scopes.`}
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
                                type={asset.type}
                                src={asset.src}
                                badges={asset.badges}
                                duration={asset.duration}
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
