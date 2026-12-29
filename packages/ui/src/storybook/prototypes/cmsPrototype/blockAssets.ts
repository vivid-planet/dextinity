import { formatBytes, formatDuration, type LibraryAsset } from "./assetLibrary/assetLibraryData";
import { type Asset, assets } from "./cmsData";

const libraryIdPrefix = "library:";

// The files taken from the asset library, which may have been uploaded or duplicated while the prototype runs
const libraryFiles = new Map<string, Asset>();

/** The files a media block can show: images, and videos every browser plays. */
export function isMediaAsset(asset: LibraryAsset) {
    return !asset.archived && (asset.kind === "image" || (asset.kind === "video" && /\.(mp4|webm)$/i.test(asset.name)));
}

/** Makes a file of the asset library available to `findImage` and `findVideo`, and returns it as the blocks use it. */
export function takeLibraryAsset(asset: LibraryAsset): Asset {
    const taken: Asset = {
        id: `${libraryIdPrefix}${asset.id}`,
        name: asset.name,
        folderId: asset.folderId,
        type: asset.kind,
        src: asset.src,
        duration: asset.duration != null ? formatDuration(asset.duration) : undefined,
        size: formatBytes(asset.bytes),
        uploaded: `${asset.modified} by ${asset.uploadedBy}`,
        alt: asset.alt,
        captions: asset.captions,
        usedOn: [],
    };
    libraryFiles.set(taken.id, taken);
    return taken;
}

function findAsset(id: string | undefined, type: Asset["type"]) {
    const taken = libraryFiles.get(id ?? "");
    return (taken?.type === type ? taken : assets.find((asset) => asset.id === id && asset.type === type)) ?? null;
}

export function findImage(id: string | undefined) {
    return findAsset(id, "image");
}

export function findVideo(id: string | undefined) {
    return findAsset(id, "video");
}

/** Where the asset is edited. The sample images outside the library have no page of their own, so they lead to the library. */
export function assetHref({ id }: Asset) {
    return id.startsWith(libraryIdPrefix) ? `#assets/${id.slice(libraryIdPrefix.length)}` : "#assets";
}
