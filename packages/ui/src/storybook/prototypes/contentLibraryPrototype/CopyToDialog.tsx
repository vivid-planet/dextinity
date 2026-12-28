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
import { useContentLibrary } from "./ContentLibraryContext";
import { blockName, type ContentBlock, type ContentPage, findScope, flattenPages, getPublishedPages, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import {
    checkAssets,
    collectAssetIds,
    copyBlock,
    copyPages,
    type CopyResult,
    countUnresolvedLinks,
    getAssetFolderName,
    getBlockDestinations,
    getCopyName,
    getPagesToCopy,
    libraryFolderName,
    todayDate,
} from "./copyContent";

export type CopySubject = { kind: "pages"; pages: ContentPage[] } | { kind: "block"; block: ContentBlock };

/** How long the prototype takes to copy, to show the loading state. */
const copyDuration = 1200;

function withoutStatus(pages: ContentPage[]): TreeNode[] {
    return pages.map((page) => ({ ...page, status: undefined, children: page.children && withoutStatus(page.children) }));
}

function plural(count: number, noun: string) {
    return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** The destination preselected: the regular scope the user came from, when they may write to it, otherwise the first they may. */
export function getDefaultTargetScopeId(writableScopeIds: string[], lastRegularScopeId: string) {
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
 * "Copy page to…", also for several pages, and "Copy block to…": chooses where the copy goes and shows what happens to its assets. Stays mounted while its
 * subject is the same, so that "Try again" after an error opens it with the same choices.
 */
export function CopyToDialog({ open, onOpenChange, subject, onCopied, onFailed }: CopyToDialogProps) {
    const { content, writableScopeIds, lastRegularScopeId, setScopeContent, settings, user } = useContentLibrary();
    const [targetScopeId, setTargetScopeId] = useState<string | null>(() => getDefaultTargetScopeId(writableScopeIds, lastRegularScopeId));
    const [targetPageId, setTargetPageId] = useState<string | null>(null);
    const [parentBlockId, setParentBlockId] = useState<string | null>(null);
    const [includeSubpages, setIncludeSubpages] = useState(false);
    const [copyMissingAssets, setCopyMissingAssets] = useState(true);
    const [copying, setCopying] = useState(false);
    const [expandedIds, setExpandedIds] = useState(() => (targetScopeId != null ? content[targetScopeId].pages.map((page) => page.id) : []));
    const date = useRef(todayDate()).current;

    const source = content[libraryScopeId];
    const target = targetScopeId != null ? content[targetScopeId] : undefined;
    const targetPages = target?.pages ?? [];
    const targetPage = targetPageId != null ? flattenPages(targetPages).find((page) => page.id === targetPageId) : undefined;
    const isPage = subject.kind === "pages";
    const isSeveral = subject.kind === "pages" && subject.pages.length > 1;

    const selectedIds = subject.kind === "pages" ? subject.pages.map((page) => page.id) : [];
    const pagesToCopy = getPagesToCopy(source.pages, selectedIds, includeSubpages);
    const copiedPages = flattenPages(pagesToCopy);
    const copiedBlocks = subject.kind === "pages" ? copiedPages.flatMap((page) => page.blocks) : [subject.block];
    // Subpages that are selected themselves are part of the copy in any case
    const subpageCount = flattenPages(getPagesToCopy(source.pages, selectedIds, true)).length - selectedIds.length;
    const assetCheck = target != null ? checkAssets(collectAssetIds(copiedBlocks), source.assets, target) : undefined;
    const publishedIds = flattenPages(getPublishedPages(source.pages)).map((page) => page.id);
    const hiddenCount = copiedPages.filter((page) => !publishedIds.includes(page.id)).length;
    const unresolvedLinks = countUnresolvedLinks(
        copiedBlocks,
        copiedPages.map((page) => page.id),
    );
    const contentName = subject.kind === "pages" ? getCopyName(pagesToCopy) : blockName(subject.block);
    const folderPath = `${libraryFolderName} / ${getAssetFolderName(target?.folders ?? [], contentName, date)}`;

    const destinations = subject.kind === "block" ? getBlockDestinations(targetPage, subject.block.type) : [];
    const parentBlock = destinations.find((destination) => destination.blockId === parentBlockId) ?? destinations[0];
    const canCopy = targetScopeId != null && targetPage != null && (isPage || parentBlock != null);

    function changeScope(scopeId: string | null) {
        setTargetScopeId(scopeId);
        setTargetPageId(null);
        setParentBlockId(null);
        setExpandedIds(scopeId != null ? (content[scopeId]?.pages ?? []).map((page) => page.id) : []);
    }

    function copy() {
        if (!canCopy || target == null || targetScopeId == null || targetPage == null) {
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
                subject.kind === "pages"
                    ? copyPages(source, target, { pages: pagesToCopy, parentId: targetPage.id, copyMissingAssets, date, editor: user.name })
                    : copyBlock(source, target, {
                          block: subject.block,
                          targetPageId: targetPage.id,
                          parentBlockId: parentBlock?.blockId ?? null,
                          copyMissingAssets,
                          date,
                      });
            setScopeContent(targetScopeId, result.target);
            onCopied(targetScopeId, result);
        }, copyDuration);
    }

    const pageCount = copiedPages.length;
    const copyLabel = isPage ? (pageCount > 1 ? `Copy ${pageCount} pages` : "Copy page") : "Copy block";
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
            title={isSeveral ? `Copy ${selectedIds.length} pages to…` : isPage ? "Copy page to…" : "Copy block to…"}
            description={
                isSeveral
                    ? "Create independent copies of these pages in another scope."
                    : `Create an independent copy of this ${isPage ? "page" : "block"} in another scope.`
            }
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
                            {pagesToCopy.length > 1
                                ? `Become the last subpages of “${targetPage.label}”, as drafts.`
                                : `Becomes the last subpage of “${targetPage.label}”, as a draft.`}
                        </Typography>
                    )}
                </div>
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
                {assetCheck != null && (
                    <AssetSection
                        referencedCount={assetCheck.referenced.length}
                        reusedCount={assetCheck.reused.length}
                        missingCount={assetCheck.missing.length}
                        copyMissing={copyMissingAssets}
                        onCopyMissingChange={setCopyMissingAssets}
                        folderPath={folderPath}
                    />
                )}
                {hiddenCount > 0 && (
                    <Banner color="info">
                        {copiedPages.length === 1
                            ? "Editors don’t see this page in the library yet. In the destination, they will see the copy."
                            : `Editors don’t see ${hiddenCount} of these ${copiedPages.length} pages in the library yet. In the destination, they will see the copies.`}
                    </Banner>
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
