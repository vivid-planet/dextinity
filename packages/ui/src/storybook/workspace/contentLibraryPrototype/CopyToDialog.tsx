import { useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Button } from "../../../components/button/Button";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { Dialog } from "../../../components/dialog/Dialog";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { Select } from "../../../components/select/Select";
import { type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { Typography } from "../../../components/typography/Typography";
import type { LibraryAsset } from "../cmsPrototype/assetLibrary/assetLibraryData";
import type { SitePage } from "../cmsPrototype/cmsData";
import { useContentLibrary } from "./ContentLibraryContext";
import { blockName, type ContentBlock, findScope, flattenPages, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import {
    checkAssets,
    collectAssetIds,
    copyAssetsToScope,
    copyBlock,
    copyPages,
    type CopyResult,
    countUnresolvedLinks,
    getAssetFolderName,
    getBlockDestinations,
    getCopiedTrees,
    getFolderPath,
    getPagesName,
    libraryFolderName,
    todayDate,
} from "./copyContent";

export type CopySubject = { kind: "pages"; pages: SitePage[] } | { kind: "block"; block: ContentBlock } | { kind: "assets"; assets: LibraryAsset[] };

/** How long the prototype takes to copy, to show the loading state. */
const copyDuration = 1200;

function withoutStatus(pages: SitePage[]): TreeNode[] {
    return pages.map((page) => ({ ...page, status: undefined, children: page.children && withoutStatus(page.children) }));
}

function plural(count: number, noun: string) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** The destination preselected: the regular scope the user came from, when they may write to it, otherwise the first they may. */
function getDefaultTargetScopeId(writableScopeIds: string[], lastRegularScopeId: string) {
    return writableScopeIds.includes(lastRegularScopeId) ? lastRegularScopeId : (writableScopeIds[0] ?? null);
}

function AssetSection({
    referencedCount,
    reusedCount,
    missingCount,
    copyMissing,
    onCopyMissingChange,
    folderPath,
}: {
    referencedCount: number;
    reusedCount: number;
    missingCount: number;
    copyMissing: boolean;
    onCopyMissingChange: (copyMissing: boolean) => void;
    folderPath: string;
}) {
    if (referencedCount === 0) {
        return null;
    }
    if (missingCount === 0) {
        return (
            <p className={styles.assetsAvailable}>
                <Icon name="check-circle" />
                {referencedCount === 1
                    ? "The asset is already available in the destination scope."
                    : `All ${referencedCount} assets are already available in the destination scope.`}
            </p>
        );
    }
    return (
        <div className={styles.assetSection}>
            <div className={styles.option}>
                <Checkbox checked={copyMissing} onChange={onCopyMissingChange}>
                    {`Copy missing assets (${missingCount})`}
                </Checkbox>
                <Typography variant="small" className={styles.optionDescription}>
                    Copy images and files that don’t yet exist in the destination scope. Existing assets will be reused.
                </Typography>
            </div>
            {copyMissing ? (
                <div className={styles.assetDestination}>
                    {reusedCount > 0 && (
                        <Typography variant="small">
                            {reusedCount === 1 ? "1 existing asset will be reused." : `${reusedCount} existing assets will be reused.`}
                        </Typography>
                    )}
                    <Typography variant="label">Asset destination</Typography>
                    <span className={styles.folderPath}>
                        <Icon name="folder" />
                        {folderPath}
                    </span>
                </div>
            ) : (
                <Banner color="warning">
                    {`${plural(missingCount, "asset")} will be skipped. Some images and files will be missing from the copied content.`}
                </Banner>
            )}
        </div>
    );
}

/** The name of the assets' new folder: their folder, when they share one, else the first asset. */
function getAssetsName(assets: LibraryAsset[], folders: { id: string; name: string }[]) {
    const folderIds = new Set(assets.map((asset) => asset.folderId));
    if (assets.length > 1 && folderIds.size === 1) {
        return folders.find((folder) => folder.id === assets[0].folderId)?.name ?? "Assets";
    }
    const name = assets[0]?.name.replace(/\.\w+$/, "") ?? "Assets";
    return assets.length > 1 ? `${name} and ${assets.length - 1} more` : name;
}

const newFolderValue = "new";

export interface CopyToDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    subject: CopySubject;
    /** Called once the copy is in the destination. */
    onCopied: (targetScopeId: string, result: CopyResult) => void;
    /** Called when the copy failed, with nothing changed in the destination. */
    onFailed: () => void;
}

/**
 * "Copy page to…" and "Copy block to…": chooses where the copy goes and shows what happens to its assets. Stays mounted while its
 * subject is the same, so that "Try again" after an error opens it with the same choices.
 */
export function CopyToDialog({ open, onOpenChange, subject, onCopied, onFailed }: CopyToDialogProps) {
    const { content, writableScopeIds, lastRegularScopeId, setScopeContent, settings } = useContentLibrary();
    const [targetScopeId, setTargetScopeId] = useState<string | null>(() => getDefaultTargetScopeId(writableScopeIds, lastRegularScopeId));
    const [targetPageId, setTargetPageId] = useState<string | null>(null);
    const [parentBlockId, setParentBlockId] = useState<string | null>(null);
    const [includeSubpages, setIncludeSubpages] = useState(false);
    const [copyMissingAssets, setCopyMissingAssets] = useState(true);
    const [targetFolderId, setTargetFolderId] = useState(newFolderValue);
    const [copying, setCopying] = useState(false);
    const [expandedIds, setExpandedIds] = useState(() => (targetScopeId != null ? content[targetScopeId].pages.map((page) => page.id) : []));
    const date = useRef(todayDate()).current;

    const source = content[libraryScopeId];
    const target = targetScopeId != null ? content[targetScopeId] : undefined;
    const targetPages = target?.pages ?? [];
    const targetPage = targetPageId != null ? flattenPages(targetPages).find((page) => page.id === targetPageId) : undefined;
    const isPage = subject.kind === "pages";
    const isAssets = subject.kind === "assets";

    const trees = subject.kind === "pages" ? getCopiedTrees(subject.pages, includeSubpages) : [];
    const copiedPages = flattenPages(trees);
    const copiedBlocks =
        subject.kind === "pages" ? copiedPages.flatMap((page) => source.blocks[page.id] ?? []) : subject.kind === "block" ? [subject.block] : [];
    const subpageCount =
        subject.kind === "pages"
            ? flattenPages(getCopiedTrees(subject.pages, true)).length - flattenPages(getCopiedTrees(subject.pages, false)).length
            : 0;
    const assetIds = subject.kind === "assets" ? subject.assets.map((asset) => asset.id) : collectAssetIds(copiedBlocks);
    const assetCheck = target != null ? checkAssets(assetIds, source, target) : undefined;
    const unresolvedLinks = countUnresolvedLinks(
        copiedBlocks,
        copiedPages.map((page) => page.id),
    );
    const contentName =
        subject.kind === "pages"
            ? getPagesName(trees)
            : subject.kind === "block"
              ? blockName(subject.block)
              : getAssetsName(subject.assets, source.folders);
    const newFolderName = getAssetFolderName(target?.folders ?? [], contentName, date);
    const folderPath = `${libraryFolderName} / ${newFolderName}`;

    const destinations =
        subject.kind === "block"
            ? getBlockDestinations(targetPage != null ? (target?.blocks[targetPage.id] ?? []) : undefined, subject.block.type)
            : [];
    const parentBlock = destinations.find((destination) => destination.blockId === parentBlockId) ?? destinations[0];
    const canCopy = isAssets
        ? targetScopeId != null && assetCheck != null && assetCheck.missing.length > 0
        : targetScopeId != null && targetPage != null && (isPage || parentBlock != null);

    function changeScope(scopeId: string | null) {
        setTargetScopeId(scopeId);
        setTargetPageId(null);
        setParentBlockId(null);
        setTargetFolderId(newFolderValue);
        setExpandedIds(scopeId != null ? (content[scopeId]?.pages ?? []).map((page) => page.id) : []);
    }

    function copy() {
        if (!canCopy || target == null || targetScopeId == null) {
            return;
        }
        setCopying(true);
        window.setTimeout(() => {
            setCopying(false);
            onOpenChange(false);
            if (settings.failCopies) {
                onFailed();
                return;
            }
            const result =
                subject.kind === "assets"
                    ? copyAssetsToScope(source, target, {
                          assets: subject.assets,
                          destination: targetFolderId === newFolderValue ? { newFolderName } : { folderId: targetFolderId },
                          date,
                      })
                    : targetPage == null
                      ? undefined
                      : subject.kind === "pages"
                        ? copyPages(source, target, { trees, parentId: targetPage.id, copyMissingAssets, date })
                        : copyBlock(source, target, {
                              block: subject.block,
                              targetPageId: targetPage.id,
                              parentBlockId: parentBlock?.blockId ?? null,
                              copyMissingAssets,
                              date,
                          });
            if (result == null) {
                return;
            }
            setScopeContent(targetScopeId, result.target);
            onCopied(targetScopeId, result);
        }, copyDuration);
    }

    const pageCount = copiedPages.length;
    const assetCount = assetCheck?.missing.length ?? (subject.kind === "assets" ? subject.assets.length : 0);
    const copyLabel = isPage
        ? pageCount > 1
            ? `Copy ${pageCount} pages`
            : "Copy page"
        : isAssets
          ? assetCount > 1
              ? `Copy ${assetCount} assets`
              : "Copy asset"
          : "Copy block";
    const noun = isPage ? (trees.length > 1 ? "pages" : "page") : isAssets ? (assetIds.length > 1 ? "assets" : "asset") : "block";
    const folderOptions = [
        { value: newFolderValue, label: `New folder: ${folderPath}` },
        ...(target?.folders ?? []).map((folder) => ({ value: folder.id, label: getFolderPath(target?.folders ?? [], folder.id) })),
    ];
    const scopeOptions = writableScopeIds.map((id) => ({ value: id, label: findScope(id).label }));

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!copying) {
                    onOpenChange(nextOpen);
                }
            }}
            dismissible={!copying}
            title={`Copy ${noun} to…`}
            description={`Create an independent copy of ${noun === "pages" || noun === "assets" ? "these" : "this"} ${noun} in another scope.`}
            footer={
                <>
                    <Button variant="outlined" color="secondary" disabled={copying} onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button disabled={!canCopy} loading={copying} onClick={copy}>
                        {copyLabel}
                    </Button>
                </>
            }
        >
            <div className={styles.copyForm}>
                <Field label="Scope" description={scopeOptions.length === 1 ? "The only scope you can edit." : undefined}>
                    <Select
                        name="scope"
                        options={scopeOptions}
                        value={targetScopeId}
                        onChange={changeScope}
                        readOnly={scopeOptions.length === 1 || copying}
                        placeholder="Choose a scope"
                    />
                </Field>
                {isAssets && targetScopeId != null && assetCheck != null && (
                    <>
                        {assetCheck.missing.length > 0 && (
                            <Field label="Folder" description="New folders are created in “Content Library”.">
                                <Select
                                    name="folder"
                                    options={folderOptions}
                                    value={targetFolderId}
                                    onChange={(value) => setTargetFolderId(value ?? newFolderValue)}
                                />
                            </Field>
                        )}
                        {assetCheck.reused.length > 0 && (
                            <Banner color="info">
                                {assetCheck.missing.length === 0
                                    ? `${assetCheck.reused.length === 1 ? "The asset is" : `All ${assetCheck.reused.length} assets are`} already in ${findScope(targetScopeId).label}, in the same version. There’s nothing to copy.`
                                    : `${plural(assetCheck.reused.length, "asset")} ${assetCheck.reused.length === 1 ? "is" : "are"} already in ${findScope(targetScopeId).label} and won’t be copied again.`}
                            </Banner>
                        )}
                    </>
                )}
                {!isAssets && (
                    <div className={styles.fieldGroup}>
                        <Typography variant="label">{isPage ? "Parent page" : "Page"}</Typography>
                        <div className={styles.targetTree}>
                            <TreeView
                                key={targetScopeId}
                                aria-label={isPage ? "Parent page" : "Page"}
                                nodes={withoutStatus(targetPages)}
                                expandedIds={expandedIds}
                                onExpandedChange={setExpandedIds}
                                selectedId={targetPageId ?? undefined}
                                onSelect={(id) => {
                                    setTargetPageId(id);
                                    setParentBlockId(null);
                                }}
                            />
                        </div>
                        {isPage && targetPage != null && (
                            <Typography variant="small" aria-live="polite" className={styles.optionDescription}>
                                {trees.length > 1
                                    ? `Become the last subpages of “${targetPage.label}”, as drafts.`
                                    : `Becomes the last subpage of “${targetPage.label}”, as a draft.`}
                            </Typography>
                        )}
                    </div>
                )}
                {subject.kind === "block" && targetPage != null && (
                    <Field
                        label="Parent block"
                        description={destinations.length > 0 ? "Only areas that take this type of block. The copy is added at the end." : undefined}
                    >
                        {destinations.length > 0 ? (
                            <Select
                                name="parentBlock"
                                options={destinations.map((destination) => ({ value: destination.blockId ?? "main", label: destination.label }))}
                                value={parentBlock?.blockId ?? "main"}
                                onChange={(value) => setParentBlockId(value === "main" ? null : value)}
                            />
                        ) : (
                            <Banner color="info">{`“${targetPage.label}” has no area that takes a ${blockName(subject.block)} block. Choose another page.`}</Banner>
                        )}
                    </Field>
                )}
                {subject.kind === "pages" && subpageCount > 0 && (
                    <div className={styles.option}>
                        <Checkbox checked={includeSubpages} onChange={setIncludeSubpages}>
                            {`Include subpages (${subpageCount})`}
                        </Checkbox>
                        <Typography variant="small" className={styles.optionDescription}>
                            Copy all nested pages and preserve their structure.
                        </Typography>
                    </div>
                )}
                {assetCheck != null && !isAssets && (
                    <AssetSection
                        referencedCount={assetCheck.referenced.length}
                        reusedCount={assetCheck.reused.length}
                        missingCount={assetCheck.missing.length}
                        copyMissing={copyMissingAssets}
                        onCopyMissingChange={setCopyMissingAssets}
                        folderPath={folderPath}
                    />
                )}
                {unresolvedLinks > 0 && (
                    <Banner color="info">
                        {unresolvedLinks === 1
                            ? "1 link points to a page that isn’t part of the copy. The copy keeps its text, without the link."
                            : `${unresolvedLinks} links point to pages that aren’t part of the copy. The copy keeps their texts, without the links.`}
                    </Banner>
                )}
            </div>
        </Dialog>
    );
}
