import { formatBytes, formatDuration, type LibraryAsset, libraryAssets } from "./assetLibrary/assetLibraryData";
import { type Asset, assets } from "./cmsData";

const libraryIdPrefix = "library:";

let currentLibraryAssets = libraryAssets;

/** Lets `findImage` and `findVideo` find the files as they are in the asset library now, e.g. renamed, uploaded, or deleted. */
export function setCurrentLibraryAssets(assetsNow: LibraryAsset[]) {
    currentLibraryAssets = assetsNow;
}

/** The files a media block can show: images, and videos every browser plays. */
export function isMediaAsset(asset: LibraryAsset) {
    return !asset.archived && (asset.kind === "image" || (asset.kind === "video" && /\.(mp4|webm)$/i.test(asset.name)));
}

/** Whether the image is made of pixels, as the preview image of a video has to be. */
export function isPixelImage({ name }: { name: string }) {
    return !/\.svg$/i.test(name);
}

/** Whether the image is a drawing that stays sharp at any size, as an icon has to be. */
export function isVectorImage(asset: { name: string }) {
    return !isPixelImage(asset);
}

/** Videos are delivered as they were uploaded, so a larger one loads slowly. */
export function isLargeVideo({ bytes }: Asset) {
    return bytes != null && bytes > 10_000_000;
}

/** A file of the asset library as the blocks use it. */
export function takeLibraryAsset(asset: LibraryAsset): Asset {
    return {
        id: `${libraryIdPrefix}${asset.id}`,
        name: asset.name,
        folderId: asset.folderId,
        type: asset.kind === "audio" ? "document" : asset.kind,
        src: asset.src,
        duration: asset.duration != null ? formatDuration(asset.duration) : undefined,
        size: formatBytes(asset.bytes),
        bytes: asset.bytes,
        uploaded: `${asset.modified} by ${asset.uploadedBy}`,
        alt: asset.alt,
        focalPoint: asset.focalPoint,
        captions: asset.captions,
        usedOn: [],
    };
}

function findLibraryAsset(id: string | undefined) {
    const file = currentLibraryAssets.find((asset) => `${libraryIdPrefix}${asset.id}` === id);
    return file != null ? takeLibraryAsset(file) : undefined;
}

/** The images, videos, or files of any kind a block can choose from, in the asset library's current state. */
export function selectableAssets(libraryFilesNow: LibraryAsset[], kind: "image" | "video" | "file") {
    if (kind === "file") {
        return [...assets, ...libraryFilesNow.filter((asset) => !asset.archived).map(takeLibraryAsset)];
    }
    const samples = kind === "image" ? assets.filter((asset) => asset.type === "image") : [];
    return [...samples, ...libraryFilesNow.filter((asset) => asset.kind === kind && isMediaAsset(asset)).map(takeLibraryAsset)];
}

/** The file of any kind, e.g. for a download. */
export function findFile(id: string | undefined) {
    return assets.find((sample) => sample.id === id) ?? findLibraryAsset(id) ?? null;
}

function findAsset(id: string | undefined, type: Asset["type"]) {
    const asset = findFile(id);
    return asset?.type === type ? asset : null;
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
