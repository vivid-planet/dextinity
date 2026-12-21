import type { LibraryAsset, LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { SitePage } from "../cmsPrototype/cmsData";
import {
    blockName,
    type BlockType,
    blockTypes,
    type ContentBlock,
    flattenBlocks,
    flattenPages,
    mainContentAccepts,
    type ScopeContent,
} from "./contentLibraryData";

/**
 * Copying from the Content Library into a regular scope, shared by "Copy page to…" and "Copy block to…": the copy gets new ids, its
 * assets are matched against the destination's, and nothing in the destination that exists already changes.
 */

let copyCounter = 0;

function nextCopyId(id: string) {
    copyCounter += 1;
    return `${id}-copy-${copyCounter}`;
}

export function countSubpages(page: SitePage): number {
    return flattenPages(page.children ?? []).length;
}

/** The pages a copy takes: the page, and its subpages when they come along. */
export function pagesInCopy(page: SitePage, includeSubpages: boolean) {
    return includeSubpages ? flattenPages([page]) : [page];
}

/** The ids of the assets the blocks show, each once. */
export function collectAssetIds(blocks: ContentBlock[]) {
    return [...new Set(flattenBlocks(blocks).flatMap((block) => (block.assetId != null ? [block.assetId] : [])))];
}

interface AssetCheck {
    /** Every asset the copy shows, from the source scope. */
    referenced: LibraryAsset[];
    /** The source's assets that the destination has in the same version, with the destination's asset to use. */
    reused: { source: LibraryAsset; target: LibraryAsset }[];
    /** The source's assets that the destination doesn't have, or only in another version. */
    missing: LibraryAsset[];
}

/**
 * Matches the assets by where they come from and by their content: the file name alone doesn't tell whether the destination has the
 * asset, and a newer version of the original, or a changed local copy, is another asset.
 */
export function checkAssets(assetIds: string[], source: ScopeContent, target: ScopeContent): AssetCheck {
    const referenced = assetIds.flatMap((id) => source.assets.filter((asset) => asset.id === id));
    const reused: AssetCheck["reused"] = [];
    const missing: LibraryAsset[] = [];
    for (const asset of referenced) {
        const originId = source.origins[asset.id] ?? asset.id;
        const match = target.assets.find((candidate) => target.origins[candidate.id] === originId && candidate.contentHash === asset.contentHash);
        if (match) {
            reused.push({ source: asset, target: match });
        } else {
            missing.push(asset);
        }
    }
    return { referenced, reused, missing };
}

export const libraryFolderName = "Content Library";

/** `{Content name} – {YYYY-MM-DD}`, numbered when the destination has that folder already. */
export function getAssetFolderName(folders: LibraryFolder[], contentName: string, date: string) {
    const libraryFolder = folders.find((folder) => folder.parentId == null && folder.name === libraryFolderName);
    const siblings = new Set(folders.filter((folder) => libraryFolder != null && folder.parentId === libraryFolder.id).map((folder) => folder.name));
    const base = `${contentName} – ${date}`;
    let name = base;
    for (let number = 2; siblings.has(name); number++) {
        name = `${base} (${number})`;
    }
    return name;
}

export function todayDate() {
    return new Date().toISOString().slice(0, 10);
}

interface AssetCopy {
    assets: LibraryAsset[];
    folders: LibraryFolder[];
    origins: Record<string, string>;
    /** The destination's asset for each source asset; `null` for an asset that wasn't copied. */
    assetIdMap: Map<string, string | null>;
}

function copyAssets(
    source: ScopeContent,
    target: ScopeContent,
    check: AssetCheck,
    { copyMissing, folderName, date }: { copyMissing: boolean; folderName: string; date: string },
): AssetCopy {
    const assetIdMap = new Map<string, string | null>();
    for (const { source: asset, target: match } of check.reused) {
        assetIdMap.set(asset.id, match.id);
    }
    if (!copyMissing || check.missing.length === 0) {
        for (const asset of check.missing) {
            assetIdMap.set(asset.id, null);
        }
        return { assets: target.assets, folders: target.folders, origins: target.origins, assetIdMap };
    }
    const folders = [...target.folders];
    let libraryFolder = folders.find((folder) => folder.parentId == null && folder.name === libraryFolderName);
    if (libraryFolder == null) {
        libraryFolder = { id: nextCopyId("folder-library"), name: libraryFolderName, parentId: null, modified: date };
        folders.push(libraryFolder);
    }
    const folder: LibraryFolder = { id: nextCopyId("folder"), name: folderName, parentId: libraryFolder.id, modified: date };
    folders.push(folder);
    const origins = { ...target.origins };
    const copies = check.missing.map((asset) => {
        const copy: LibraryAsset = { ...asset, id: nextCopyId(asset.id), folderId: folder.id, modified: date, usages: [] };
        assetIdMap.set(asset.id, copy.id);
        origins[copy.id] = source.origins[asset.id] ?? asset.id;
        return copy;
    });
    return { assets: [...target.assets, ...copies], folders, origins, assetIdMap };
}

/** Links to pages outside the copy, which the destination doesn't have, so the copy can't keep them. */
export function countUnresolvedLinks(blocks: ContentBlock[], copiedPageIds: string[]) {
    return flattenBlocks(blocks).filter((block) => block.linkPageId != null && !copiedPageIds.includes(block.linkPageId)).length;
}

function copyBlocks(blocks: ContentBlock[], assetIdMap: Map<string, string | null>, pageIdMap: Map<string, string>): ContentBlock[] {
    return blocks.map((block) => ({
        ...block,
        id: nextCopyId(block.id),
        assetId: block.assetId != null ? (assetIdMap.get(block.assetId) ?? null) : block.assetId,
        linkPageId: block.linkPageId != null ? (pageIdMap.get(block.linkPageId) ?? null) : block.linkPageId,
        children: block.children && copyBlocks(block.children, assetIdMap, pageIdMap),
    }));
}

function joinPath(parentPath: string, segment: string) {
    return `${parentPath === "/" ? "" : parentPath}/${segment}`;
}

function lastSegment(path: string | undefined) {
    return path?.split("/").filter(Boolean).at(-1) ?? "page";
}

/** The page's address under the new parent; an address the parent's subpages have already gets a number, as when adding a page. */
function uniquePath(siblings: SitePage[], parentPath: string, segment: string) {
    const taken = new Set(siblings.map((page) => page.path));
    let path = joinPath(parentPath, segment);
    for (let number = 2; taken.has(path); number++) {
        path = joinPath(parentPath, `${segment}-${number}`);
    }
    return path;
}

function copyPageTree(
    page: SitePage,
    { path, includeSubpages, pageIdMap }: { path: string; includeSubpages: boolean; pageIdMap: Map<string, string> },
): SitePage {
    return {
        ...page,
        id: pageIdMap.get(page.id) ?? page.id,
        icon: undefined,
        path,
        status: "unpublished",
        editor: "Max Mustermann",
        edited: "Just now",
        children: includeSubpages
            ? page.children?.map((child) => copyPageTree(child, { path: joinPath(path, lastSegment(child.path)), includeSubpages, pageIdMap }))
            : undefined,
    };
}

function addChildPage(pages: SitePage[], parentId: string, child: SitePage): SitePage[] {
    return pages.map((page) =>
        page.id === parentId
            ? { ...page, children: [...(page.children ?? []), child] }
            : { ...page, children: page.children && addChildPage(page.children, parentId, child) },
    );
}

export interface CopyResult {
    target: ScopeContent;
    /** The copied page, or the page the copied block went to. */
    pageId: string;
    blockId?: string;
    pageCount: number;
}

export function copyPage(
    source: ScopeContent,
    target: ScopeContent,
    {
        page,
        parentId,
        includeSubpages,
        copyMissingAssets,
        date,
    }: { page: SitePage; parentId: string; includeSubpages: boolean; copyMissingAssets: boolean; date: string },
): CopyResult {
    const copiedPages = pagesInCopy(page, includeSubpages);
    const check = checkAssets(collectAssetIds(copiedPages.flatMap((copied) => source.blocks[copied.id] ?? [])), source, target);
    const assetCopy = copyAssets(source, target, check, {
        copyMissing: copyMissingAssets,
        folderName: getAssetFolderName(target.folders, page.label, date),
        date,
    });
    const pageIdMap = new Map(copiedPages.map((copied) => [copied.id, nextCopyId(copied.id)]));
    const parent = flattenPages(target.pages).find((candidate) => candidate.id === parentId);
    const path = uniquePath(parent?.children ?? [], parent?.path ?? "/", lastSegment(page.path));
    const copy = copyPageTree(page, { path, includeSubpages, pageIdMap });
    const blocks = { ...target.blocks };
    for (const copied of copiedPages) {
        blocks[pageIdMap.get(copied.id) ?? copied.id] = copyBlocks(source.blocks[copied.id] ?? [], assetCopy.assetIdMap, pageIdMap);
    }
    return {
        target: {
            pages: addChildPage(target.pages, parentId, copy),
            blocks,
            assets: assetCopy.assets,
            folders: assetCopy.folders,
            origins: assetCopy.origins,
        },
        pageId: copy.id,
        pageCount: copiedPages.length,
    };
}

/** Where a block can go on a page: the main content, or a block that takes blocks of its type. */
interface BlockDestination {
    /** `null` for the page's main content. */
    blockId: string | null;
    label: string;
}

export function getBlockDestinations(blocks: ContentBlock[] | undefined, type: BlockType): BlockDestination[] {
    if (blocks == null) {
        return [];
    }
    const main: BlockDestination[] = mainContentAccepts.includes(type) ? [{ blockId: null, label: "Main content" }] : [];
    const containers = flattenBlocks(blocks)
        .filter((block) => blockTypes[block.type].accepts?.includes(type))
        .map((block) => ({ blockId: block.id, label: `${blockName(block)} (${blockTypes[block.type].label})` }));
    return [...main, ...containers];
}

function appendBlock(blocks: ContentBlock[], parentBlockId: string | null, block: ContentBlock): ContentBlock[] {
    if (parentBlockId == null) {
        return [...blocks, block];
    }
    return blocks.map((candidate) =>
        candidate.id === parentBlockId
            ? { ...candidate, children: [...(candidate.children ?? []), block] }
            : { ...candidate, children: candidate.children && appendBlock(candidate.children, parentBlockId, block) },
    );
}

export function copyBlock(
    source: ScopeContent,
    target: ScopeContent,
    {
        block,
        targetPageId,
        parentBlockId,
        copyMissingAssets,
        date,
    }: { block: ContentBlock; targetPageId: string; parentBlockId: string | null; copyMissingAssets: boolean; date: string },
): CopyResult {
    const check = checkAssets(collectAssetIds([block]), source, target);
    const assetCopy = copyAssets(source, target, check, {
        copyMissing: copyMissingAssets,
        folderName: getAssetFolderName(target.folders, blockName(block), date),
        date,
    });
    const [copy] = copyBlocks([block], assetCopy.assetIdMap, new Map());
    return {
        target: {
            pages: target.pages,
            blocks: { ...target.blocks, [targetPageId]: appendBlock(target.blocks[targetPageId] ?? [], parentBlockId, copy) },
            assets: assetCopy.assets,
            folders: assetCopy.folders,
            origins: assetCopy.origins,
        },
        pageId: targetPageId,
        blockId: copy.id,
        pageCount: 0,
    };
}
