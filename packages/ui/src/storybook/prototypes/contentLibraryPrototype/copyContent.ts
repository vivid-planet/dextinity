import { getDescendantFolderIds, getFolder, getFolderTrail, type LibraryFolder, today } from "../cmsPrototype/assetLibrary/assetLibraryData";
import { localParentPath } from "../cmsPrototype/pageTreeState";
import {
    type BlockType,
    blockTypes,
    type ContentBlock,
    type ContentPage,
    findPageTrail,
    flattenBlocks,
    flattenPages,
    mainContentAccepts,
    type ScopeContent,
} from "./contentLibraryData";
import { getAssetsInFolder, type ScopeAsset } from "./scopeAssets";

/**
 * Copying from the Content Library into a regular scope, shared by "Copy to…" of pages, blocks, and assets: the copy gets new ids, its
 * assets are matched against the destination's, and nothing in the destination that exists already changes.
 */

let copyCounter = 0;

function nextCopyId(id: string) {
    copyCounter += 1;
    return `${id}-copy-${copyCounter}`;
}

/**
 * The page trees a copy of the selected pages creates, in the source's order. A selected page below another selected page stays below
 * it. Without the subpages, a page between the two that isn't selected is left out, and the lower page moves up.
 */
export function getPagesToCopy(sourcePages: ContentPage[], selectedIds: string[], includeSubpages: boolean): ContentPage[] {
    return sourcePages.flatMap((page) => {
        if (!selectedIds.includes(page.id)) {
            return getPagesToCopy(page.children ?? [], selectedIds, includeSubpages);
        }
        return [includeSubpages ? page : { ...page, children: getPagesToCopy(page.children ?? [], selectedIds, includeSubpages) }];
    });
}

/** What a copy of the pages is called, e.g. in the name of its asset folder: "Focus One", or "Focus One and 2 more". */
export function getCopyName(pages: ContentPage[]) {
    return pages.length > 1 ? `${pages[0].label} and ${pages.length - 1} more` : (pages[0]?.label ?? "");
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
        const match = target.assets.find((asset) => !asset.archived && asset.originId === originId && asset.contentHash === source.contentHash);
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
    assets: ScopeAsset[];
    folders: LibraryFolder[];
    /** The destination's asset for each source asset; `null` for an asset that wasn't copied. */
    assetIdMap: Map<string, string | null>;
    /** The new folder, when assets were copied. */
    folder?: { id: string; path: string };
}

/** The library asset's copy in the destination, as the current version, with the original's settings such as the alt text. */
function createAssetCopy(source: ScopeAsset, folderId: string, editor: string): ScopeAsset {
    return {
        ...source,
        id: nextCopyId(source.id),
        folderId,
        originId: source.originId ?? source.id,
        modified: today,
        uploadedBy: editor,
        usages: [],
        archived: false,
    };
}

/** The new folder of a copy, `Content Library / {folderName}`, added to the destination's folders. */
function addCopyFolder(folders: LibraryFolder[], folderName: string) {
    const nextFolders = [...folders];
    let libraryFolder = nextFolders.find((folder) => folder.parentId == null && folder.name === libraryFolderName);
    if (libraryFolder == null) {
        libraryFolder = { id: nextCopyId("folder-library"), name: libraryFolderName, parentId: null, modified: today };
        nextFolders.push(libraryFolder);
    }
    const folder: LibraryFolder = { id: nextCopyId("folder"), name: folderName, parentId: libraryFolder.id, modified: today };
    nextFolders.push(folder);
    return { folders: nextFolders, folderId: folder.id };
}

function copyAssets(
    target: ScopeContent,
    check: AssetCheck,
    { copyMissing, folderName, editor }: { copyMissing: boolean; folderName: string; editor: string },
): AssetCopy {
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
    const { folders, folderId } = addCopyFolder(target.folders, folderName);
    const copies = check.missing.map((source) => {
        const copy = createAssetCopy(source, folderId, editor);
        assetIdMap.set(source.id, copy.id);
        return copy;
    });
    return {
        assets: [...target.assets, ...copies],
        folders,
        assetIdMap,
        folder: { id: folderId, path: `${libraryFolderName} / ${folderName}` },
    };
}

/** The files and folders chosen for a copy. */
export interface AssetSelection {
    assetIds: string[];
    folderIds: string[];
}

/** The selected files, and those in the selected folders and their subfolders, each once, without the archived ones. */
export function getAssetsToCopy({ assets, folders }: ScopeContent, { assetIds, folderIds }: AssetSelection): ScopeAsset[] {
    const inFolders = new Set(folderIds.flatMap((id) => getAssetsInFolder(assets, folders, id)));
    return assets.filter((asset) => !asset.archived && (assetIds.includes(asset.id) || inFolders.has(asset)));
}

/** What a copy of the files and folders is called: "team-stage", "Focus One", or "Focus One and 2 more". */
export function getAssetSelectionName({ assets, folders }: ScopeContent, { assetIds, folderIds }: AssetSelection) {
    const names = [
        ...folderIds.flatMap((id) => getFolder(folders, id)?.name ?? []),
        ...assetIds.flatMap((id) => assets.find((asset) => asset.id === id)?.name.replace(/\.\w+$/, "") ?? []),
    ];
    return names.length > 1 ? `${names[0]} and ${names.length - 1} more` : (names[0] ?? "");
}

/** The file name, numbered when the folder has a file with that name already: "office (2).jpg". */
function getFreeFileName(assets: ScopeAsset[], folderId: string, name: string) {
    const taken = new Set(assets.filter((asset) => asset.folderId === folderId).map((asset) => asset.name));
    const extension = /\.\w+$/.exec(name)?.[0] ?? "";
    const base = name.slice(0, name.length - extension.length);
    let freeName = name;
    for (let number = 2; taken.has(freeName); number++) {
        freeName = `${base} (${number})${extension}`;
    }
    return freeName;
}

export interface AssetsCopyResult {
    target: ScopeContent;
    /** The new assets in the destination. */
    assetIds: string[];
    /** The folder the copy went to. */
    folderId: string;
}

/**
 * Copies files and folders into a folder of the destination, or into a new one for the copy. The selected folders keep their
 * structure, joining a folder that has the same name; the files of a single folder go straight into the new folder, which is named
 * after it. Files the destination has already aren't copied again.
 */
export function copyAssetSelection(
    source: ScopeContent,
    target: ScopeContent,
    {
        selection,
        targetFolderId,
        date,
        editor,
    }: {
        selection: AssetSelection;
        /** `null` for a new folder. */
        targetFolderId: string | null;
        date: string;
        editor: string;
    },
): AssetsCopyResult {
    const { missing } = checkAssets(
        getAssetsToCopy(source, selection).map((asset) => asset.id),
        source.assets,
        target,
    );
    const destination =
        targetFolderId != null
            ? { folders: [...target.folders], folderId: targetFolderId }
            : addCopyFolder(target.folders, getAssetFolderName(target.folders, getAssetSelectionName(source, selection), date));
    const { folders, folderId: destinationId } = destination;
    const isSingleFolder = targetFolderId == null && selection.folderIds.length === 1 && selection.assetIds.length === 0;
    const topFolderIds = selection.folderIds.filter(
        (id) => !selection.folderIds.some((otherId) => getDescendantFolderIds(source.folders, otherId).includes(id)),
    );

    function getCopyFolderId(asset: ScopeAsset) {
        const trail = getFolderTrail(source.folders, asset.folderId);
        const topIndex = trail.findIndex((folder) => topFolderIds.includes(folder.id));
        const path = topIndex === -1 ? [] : trail.slice(isSingleFolder ? topIndex + 1 : topIndex);
        return path.reduce((parentId, { name }) => {
            const existing = folders.find((folder) => folder.parentId === parentId && folder.name === name);
            if (existing != null) {
                return existing.id;
            }
            const folder: LibraryFolder = { id: nextCopyId("folder"), name, parentId, modified: today };
            folders.push(folder);
            return folder.id;
        }, destinationId);
    }

    const assets = [...target.assets];
    const assetIds = missing.map((asset) => {
        const folderId = getCopyFolderId(asset);
        const copy = { ...createAssetCopy(asset, folderId, editor), name: getFreeFileName(assets, folderId, asset.name) };
        assets.push(copy);
        return copy.id;
    });
    return { target: { ...target, assets, folders }, assetIds, folderId: destinationId };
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

/** The page's address under the new parent; an address that another page has already gets a number. */
function getFreePath(taken: Set<string>, parentPath: string, segment: string) {
    let path = joinPath(parentPath, segment);
    for (let number = 2; taken.has(path); number++) {
        path = joinPath(parentPath, `${segment}-${number}`);
    }
    return path;
}

/** The copies of the page trees. Adds their paths to `takenPaths`; a link page keeps its URL. */
function copyPageTrees(
    pages: ContentPage[],
    parentPath: string,
    takenPaths: Set<string>,
    pageIdMap: Map<string, string>,
    editor: string,
): ContentPage[] {
    return pages.map((page) => {
        const isLink = page.type === "link";
        const path = isLink ? page.path : getFreePath(takenPaths, parentPath, lastSegment(page.path));
        takenPaths.add(path);
        return {
            ...page,
            id: pageIdMap.get(page.id) ?? page.id,
            icon: undefined,
            path,
            status: "unpublished",
            edited: "Just now",
            editor,
            children:
                page.children != null && page.children.length > 0
                    ? copyPageTrees(page.children, isLink ? parentPath : path, takenPaths, pageIdMap, editor)
                    : undefined,
        };
    });
}

function mapBlocksInTree(pages: ContentPage[], map: (blocks: ContentBlock[]) => ContentBlock[]): ContentPage[] {
    return pages.map((page) => ({ ...page, blocks: map(page.blocks), children: page.children && mapBlocksInTree(page.children, map) }));
}

function addChildPages(pages: ContentPage[], parentId: string, children: ContentPage[]): ContentPage[] {
    return pages.map((page) =>
        page.id === parentId
            ? { ...page, children: [...(page.children ?? []), ...children] }
            : { ...page, children: page.children && addChildPages(page.children, parentId, children) },
    );
}

export interface CopyResult {
    target: ScopeContent;
    /** The copied page, the first of several, or the page the copied block went to. */
    pageId: string;
    blockId?: string;
    /** Whether the copy adds more than one page below the chosen parent, so that no single page shows all of it. */
    hasSeveralTopPages: boolean;
    pageCount: number;
    assetFolderPath?: string;
}

/** Copies page trees, as `getPagesToCopy` returns them, below a page of the destination. */
export function copyPages(
    source: ScopeContent,
    target: ScopeContent,
    {
        pages,
        parentId,
        copyMissingAssets,
        date,
        editor,
    }: { pages: ContentPage[]; parentId: string; copyMissingAssets: boolean; date: string; editor: string },
): CopyResult {
    const copiedPages = flattenPages(pages);
    const check = checkAssets(collectAssetIds(copiedPages.flatMap((copied) => copied.blocks)), source.assets, target);
    const assetCopy = copyAssets(target, check, {
        copyMissing: copyMissingAssets,
        folderName: getAssetFolderName(target.folders, getCopyName(pages), date),
        editor,
    });
    const pageIdMap = new Map(copiedPages.map((copied) => [copied.id, nextCopyId(copied.id)]));
    const targetPages = flattenPages(target.pages);
    const parent = targetPages.find((candidate) => candidate.id === parentId);
    const parentPath = localParentPath([...(findPageTrail(target.pages, parentId) ?? []), ...(parent != null ? [parent] : [])]);
    const takenPaths = new Set(targetPages.map((page) => page.path));
    const copies = mapBlocksInTree(copyPageTrees(pages, parentPath, takenPaths, pageIdMap, editor), (blocks) =>
        copyBlocks(blocks, assetCopy.assetIdMap, pageIdMap),
    );
    return {
        target: { pages: addChildPages(target.pages, parentId, copies), assets: assetCopy.assets, folders: assetCopy.folders },
        pageId: copies[0].id,
        hasSeveralTopPages: copies.length > 1,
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
        editor,
    }: { block: ContentBlock; targetPageId: string; parentBlockId: string | null; copyMissingAssets: boolean; date: string; editor: string },
): CopyResult {
    const check = checkAssets(collectAssetIds([block]), source.assets, target);
    const assetCopy = copyAssets(target, check, {
        copyMissing: copyMissingAssets,
        folderName: getAssetFolderName(target.folders, block.name ?? blockTypes[block.type].label, date),
        editor,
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
        hasSeveralTopPages: false,
        pageCount: 0,
        assetFolderPath: assetCopy.folder?.path,
    };
}
