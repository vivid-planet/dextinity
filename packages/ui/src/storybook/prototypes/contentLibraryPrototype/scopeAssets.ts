import { documentImage, interiorImage, landscapeImage, portraitImage } from "../../sampleImages";
import { getDescendantFolderIds, type LibraryAsset, type LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";

/** An asset of a scope, as the CMS's asset library shows it. Its `usages` follow from the scope's pages. */
export interface ScopeAsset extends LibraryAsset {
    /** The library asset a copy was made from, which stays the same across versions of the original. */
    originId?: string;
}

const imageSizes: Record<string, { width: number; height: number }> = {
    [landscapeImage]: { width: 3000, height: 2000 },
    [portraitImage]: { width: 1600, height: 2000 },
    [interiorImage]: { width: 3200, height: 2400 },
};

type AssetInput = Pick<ScopeAsset, "id" | "name" | "folderId"> & Partial<ScopeAsset>;

/** An asset with sample details; its type and preview follow from the file name, unless given. */
export function createAsset({ id, name, ...input }: AssetInput): ScopeAsset {
    const kind = name.endsWith(".pdf") ? "document" : name.endsWith(".mp4") ? "video" : "image";
    const src = input.src ?? (kind === "document" ? documentImage : landscapeImage);
    // Differs by file, but stays the same on every load
    const seed = [...name].reduce((sum, character) => sum + character.charCodeAt(0), 0);
    return {
        id,
        name,
        kind,
        src,
        ...(kind === "image" ? imageSizes[src] : {}),
        ...(kind === "video" ? { width: 1920, height: 1080, duration: 84 } : {}),
        ...(kind === "document" ? { pages: 2 + (seed % 7) } : {}),
        bytes: (kind === "video" ? 24_000_000 : 900_000) + (seed % 100) * 21_000,
        modified: `2026-10-${String(1 + (seed % 28)).padStart(2, "0")}`,
        uploadedBy: "Anna Klein",
        usages: [],
        archived: false,
        aiGenerated: false,
        alt: "",
        title: "",
        copyright: "© Muster GmbH",
        focalPoint: { x: 0.5, y: 0.45 },
        focalPointAuto: true,
        crop: "free",
        contentHash: `${id}-v1`,
        ...input,
    };
}

/** An asset of the Content Library, the origin of its copies. */
export function createLibraryAsset(input: AssetInput) {
    return createAsset({ originId: input.id, ...input });
}

/** The files a folder shows, together with those of its subfolders. */
export function getAssetsInFolder(assets: ScopeAsset[], folders: LibraryFolder[], folderId: string) {
    const folderIds = [folderId, ...getDescendantFolderIds(folders, folderId)];
    return assets.filter((asset) => !asset.archived && folderIds.includes(asset.folderId));
}
