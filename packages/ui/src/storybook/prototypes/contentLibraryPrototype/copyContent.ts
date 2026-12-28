import {
    type AssetFolder,
    type BlockType,
    blockTypes,
    type ContentBlock,
    type ContentPage,
    flattenBlocks,
    flattenPages,
    mainContentAccepts,
    type ScopeAsset,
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

export function countSubpages(page: ContentPage): number {
    return flattenPages(page.children ?? []).length;
}

/** The pages a copy takes: the page, and its subpages when they come along. */
export function pagesInCopy(page: ContentPage, includeSubpages: boolean) {
    return includeSubpages ? flattenPages([page]) : [page];
}

/** The ids of the assets the blocks show, each once. */
export function collectAssetIds(blocks: ContentBlock[]) {
    return [...new Set(flattenBlocks(blocks).flatMap((block) => (block.assetId != null ? [block.assetId] : [])))];
}

export interface AssetCheck {
    /** Every asset the copy shows, from the source scope. */
    referenced: ScopeAsset[];
    /** The source's assets that the destination has in the same version, with the destination's asset to use. */
    reused: { source: ScopeAsset; target: ScopeAsset }[];
    /** The source's assets that the destination doesn't have, or only in another version. */
    missing: ScopeAsset[];
}

/**
 * Matches the assets by where they come from and by their content: the file name alone doesn't tell whether the destination has the
 * asset, and a newer version of the original, or a changed local copy, is another asset.
 */
export function checkAssets(assetIds: string[], sourceAssets: ScopeAsset[], target: ScopeContent): AssetCheck {
    const referenced = assetIds.flatMap((id) => sourceAssets.filter((asset) => asset.id === id));
    const reused: AssetCheck["reused"] = [];
    const missing: ScopeAsset[] = [];
    for (const source of referenced) {
        const originId = source.originId ?? source.id;
        const match = target.assets.find((asset) => asset.originId === originId && asset.hash === source.hash);
        if (match) {
            reused.push({ source, target: match });
        } else {
            missing.push(source);
        }
    }
    return { referenced, reused, missing };
}

export const libraryFolderName = "Content Library";

/** `{Content name} – {YYYY-MM-DD}`, numbered when the destination has that folder already. */
export function getAssetFolderName(folders: AssetFolder[], contentName: string, date: string) {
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
    assets: ScopeAsset[];
    folders: AssetFolder[];
    /** The destination's asset for each source asset; `null` for an asset that wasn't copied. */
    assetIdMap: Map<string, string | null>;
    /** The new folder, when assets were copied. */
    folder?: { id: string; path: string };
}

function copyAssets(target: ScopeContent, check: AssetCheck, { copyMissing, folderName }: { copyMissing: boolean; folderName: string }): AssetCopy {
    const assetIdMap = new Map<string, string | null>();
    for (const { source, target: match } of check.reused) {
        assetIdMap.set(source.id, match.id);
    }
    if (!copyMissing || check.missing.length === 0) {
        for (const source of check.missing) {
            assetIdMap.set(source.id, null);
        }
        return { assets: target.assets, folders: target.folders, assetIdMap };
    }
    const folders = [...target.folders];
    let libraryFolder = folders.find((folder) => folder.parentId == null && folder.name === libraryFolderName);
    if (libraryFolder == null) {
        libraryFolder = { id: nextCopyId("folder-library"), name: libraryFolderName, parentId: null };
        folders.push(libraryFolder);
    }
    const folder: AssetFolder = { id: nextCopyId("folder"), name: folderName, parentId: libraryFolder.id };
    folders.push(folder);
    const copies = check.missing.map((source) => {
        const copy: ScopeAsset = { ...source, id: nextCopyId(source.id), folderId: folder.id, originId: source.originId ?? source.id };
        assetIdMap.set(source.id, copy.id);
        return copy;
    });
    return { assets: [...target.assets, ...copies], folders, assetIdMap, folder: { id: folder.id, path: `${libraryFolderName} / ${folderName}` } };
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

function lastSegment(path: string) {
    return path.split("/").filter(Boolean).at(-1) ?? "page";
}

/** The page's address under the new parent; an address the parent's subpages have already gets a number, as when adding a page. */
function uniquePath(siblings: ContentPage[], parentPath: string, segment: string) {
    const taken = new Set(siblings.map((page) => page.path));
    let path = joinPath(parentPath, segment);
    for (let number = 2; taken.has(path); number++) {
        path = joinPath(parentPath, `${segment}-${number}`);
    }
    return path;
}

function copyPageTree(
    page: ContentPage,
    { path, includeSubpages, pageIdMap }: { path: string; includeSubpages: boolean; pageIdMap: Map<string, string> },
): ContentPage {
    return {
        ...page,
        id: pageIdMap.get(page.id) ?? page.id,
        icon: undefined,
        path,
        status: "unpublished",
        edited: "Just now",
        blocks: page.blocks,
        children: includeSubpages
            ? page.children?.map((child) => copyPageTree(child, { path: joinPath(path, lastSegment(child.path)), includeSubpages, pageIdMap }))
            : undefined,
    };
}

function mapBlocksInTree(pages: ContentPage[], map: (blocks: ContentBlock[]) => ContentBlock[]): ContentPage[] {
    return pages.map((page) => ({ ...page, blocks: map(page.blocks), children: page.children && mapBlocksInTree(page.children, map) }));
}

function addChildPage(pages: ContentPage[], parentId: string, child: ContentPage): ContentPage[] {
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
    assetFolderPath?: string;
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
    }: { page: ContentPage; parentId: string; includeSubpages: boolean; copyMissingAssets: boolean; date: string },
): CopyResult {
    const copiedPages = pagesInCopy(page, includeSubpages);
    const check = checkAssets(collectAssetIds(copiedPages.flatMap((copied) => copied.blocks)), source.assets, target);
    const assetCopy = copyAssets(target, check, { copyMissing: copyMissingAssets, folderName: getAssetFolderName(target.folders, page.label, date) });
    const pageIdMap = new Map(copiedPages.map((copied) => [copied.id, nextCopyId(copied.id)]));
    const parent = flattenPages(target.pages).find((candidate) => candidate.id === parentId);
    const path = uniquePath(parent?.children ?? [], parent?.path ?? "/", lastSegment(page.path));
    const [copy] = mapBlocksInTree([copyPageTree(page, { path, includeSubpages, pageIdMap })], (blocks) =>
        copyBlocks(blocks, assetCopy.assetIdMap, pageIdMap),
    );
    return {
        target: { pages: addChildPage(target.pages, parentId, copy), assets: assetCopy.assets, folders: assetCopy.folders },
        pageId: copy.id,
        pageCount: copiedPages.length,
        assetFolderPath: assetCopy.folder?.path,
    };
}

/** Where a block can go on a page: the main content, or a block that takes blocks of its type. */
export interface BlockDestination {
    /** `null` for the page's main content. */
    blockId: string | null;
    label: string;
}

export function getBlockDestinations(page: ContentPage | undefined, type: BlockType): BlockDestination[] {
    if (page == null) {
        return [];
    }
    const main: BlockDestination[] = mainContentAccepts.includes(type) ? [{ blockId: null, label: "Main content" }] : [];
    const containers = flattenBlocks(page.blocks)
        .filter((block) => blockTypes[block.type].accepts?.includes(type))
        .map((block) => ({ blockId: block.id, label: `${block.name ?? blockTypes[block.type].label} (${blockTypes[block.type].label})` }));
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

function setPageBlocks(pages: ContentPage[], pageId: string, map: (blocks: ContentBlock[]) => ContentBlock[]): ContentPage[] {
    return pages.map((page) =>
        page.id === pageId
            ? { ...page, blocks: map(page.blocks) }
            : { ...page, children: page.children && setPageBlocks(page.children, pageId, map) },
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
    const check = checkAssets(collectAssetIds([block]), source.assets, target);
    const assetCopy = copyAssets(target, check, {
        copyMissing: copyMissingAssets,
        folderName: getAssetFolderName(target.folders, block.name ?? blockTypes[block.type].label, date),
    });
    const [copy] = copyBlocks([block], assetCopy.assetIdMap, new Map());
    return {
        target: {
            pages: setPageBlocks(target.pages, targetPageId, (blocks) => appendBlock(blocks, parentBlockId, copy)),
            assets: assetCopy.assets,
            folders: assetCopy.folders,
        },
        pageId: targetPageId,
        blockId: copy.id,
        pageCount: 0,
        assetFolderPath: assetCopy.folder?.path,
    };
}
