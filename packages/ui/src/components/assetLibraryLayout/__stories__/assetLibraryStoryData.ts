import { documentImage, interiorImage, landscapeImage, portraitImage } from "../../../storybook/sampleImages";
import type { AssetThumbnailBadge, AssetThumbnailType } from "../../assetThumbnail/AssetThumbnail";

export interface StoryFolder {
    id: string;
    name: string;
    parentId: string | null;
}

export type StoryAssetType = Exclude<AssetThumbnailType, "folder">;

export interface StoryAsset {
    id: string;
    name: string;
    folderId: string;
    type: StoryAssetType;
    src?: string;
    fileType: string;
    duration?: string;
    badges?: AssetThumbnailBadge[];
    size: string;
    /** How many pages use the asset. */
    usages: number;
    archived?: boolean;
}

export type LibraryItem = { kind: "folder"; id: string; folder: StoryFolder } | { kind: "file"; id: string; asset: StoryAsset };

export const folders: StoryFolder[] = [
    { id: "campaigns", name: "Campaigns", parentId: null },
    { id: "spring", name: "Spring 2026", parentId: "campaigns" },
    { id: "summer", name: "Summer 2026", parentId: "campaigns" },
    { id: "careers", name: "Careers", parentId: null },
    { id: "team", name: "Team", parentId: "careers" },
    { id: "documents", name: "Documents", parentId: null },
    { id: "imagery", name: "Imagery", parentId: null },
];

const images = [landscapeImage, interiorImage, portraitImage];

export const initialAssets: StoryAsset[] = [
    { id: "hero", name: "spring-hero.jpg", folderId: "spring", type: "image", src: landscapeImage, fileType: "JPG", size: "2.4 MB", usages: 3 },
    {
        id: "lobby",
        name: "lobby.jpg",
        folderId: "spring",
        type: "image",
        src: interiorImage,
        fileType: "JPG",
        badges: ["missingAlt"],
        size: "3.1 MB",
        usages: 1,
    },
    {
        id: "spot",
        name: "spring-spot.mp4",
        folderId: "spring",
        type: "video",
        src: landscapeImage,
        fileType: "MP4",
        duration: "0:42",
        size: "18 MB",
        usages: 1,
    },
    { id: "summer-hero", name: "summer-hero.jpg", folderId: "summer", type: "image", src: portraitImage, fileType: "JPG", size: "2.0 MB", usages: 0 },
    {
        id: "offsite",
        name: "team-offsite.jpg",
        folderId: "team",
        type: "image",
        src: interiorImage,
        fileType: "JPG",
        size: "2.8 MB",
        usages: 2,
    },
    { id: "podcast", name: "podcast-intro.mp3", folderId: "careers", type: "audio", fileType: "MP3", duration: "3:12", size: "4.6 MB", usages: 1 },
    {
        id: "benefits",
        name: "benefits.pdf",
        folderId: "careers",
        type: "document",
        src: documentImage,
        fileType: "PDF",
        size: "1.2 MB",
        usages: 4,
    },
    { id: "terms", name: "terms.pdf", folderId: "documents", type: "document", src: documentImage, fileType: "PDF", size: "220 KB", usages: 0 },
    {
        id: "old-hero",
        name: "hero-2025.jpg",
        folderId: "imagery",
        type: "image",
        src: landscapeImage,
        fileType: "JPG",
        badges: ["aiGenerated"],
        size: "2.2 MB",
        usages: 0,
        archived: true,
    },
    ...Array.from({ length: 14 }, (_, index): StoryAsset => ({
        id: `photo-${index + 1}`,
        name: `photo-${String(index + 1).padStart(2, "0")}.jpg`,
        folderId: "imagery",
        type: "image",
        src: images[index % images.length],
        fileType: "JPG",
        badges: index === 4 ? ["aiGenerated"] : undefined,
        size: `${(1.2 + (index % 5) * 0.4).toFixed(1)} MB`,
        usages: index % 3,
    })),
];

export function getFolder(folderId: string | null) {
    return folders.find((folder) => folder.id === folderId);
}

/** The folder and the folders above it, from the top. */
export function getFolderTrail(folderId: string | null): StoryFolder[] {
    const folder = getFolder(folderId);
    return folder == null ? [] : [...getFolderTrail(folder.parentId), folder];
}

export function isInFolder(folderId: string, ancestorId: string | null): boolean {
    return getFolderTrail(folderId).some((folder) => folder.id === ancestorId);
}

export function getItemName(item: LibraryItem) {
    return item.kind === "folder" ? item.folder.name : item.asset.name;
}
