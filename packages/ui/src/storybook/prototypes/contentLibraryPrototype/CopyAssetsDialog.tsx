import { useRef, useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Icon } from "../../../components/icon/Icon";
import { type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { Typography } from "../../../components/typography/Typography";
import type { LibraryFolder } from "../cmsPrototype/assetLibrary/assetLibraryData";
import { useContentLibrary } from "./ContentLibraryContext";
import { getEditorContent, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import {
    type AssetsCopyResult,
    type AssetSelection,
    checkAssets,
    copyAssetSelection,
    getAssetFolderName,
    getAssetSelectionName,
    getAssetsToCopy,
    libraryFolderName,
    todayDate,
} from "./copyContent";
import { CopyDialogFrame } from "./CopyDialogFrame";
import { getDefaultTargetScopeId } from "./CopyToDialog";

const newFolderId = "new-folder";

function folderNodes(folders: LibraryFolder[], parentId: string | null): TreeNode[] {
    return folders
        .filter((folder) => folder.parentId === parentId)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((folder) => {
            const children = folderNodes(folders, folder.id);
            return { id: folder.id, label: folder.name, type: "folder", children: children.length > 0 ? children : undefined };
        });
}

function describeFiles(count: number) {
    return count === 1 ? "1 file" : `${count} files`;
}

export interface CopyAssetsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selection: AssetSelection;
    /** Called once the copy is in the destination. */
    onCopied: (targetScopeId: string, result: AssetsCopyResult) => void;
    /** Called when the copy failed, with nothing changed in the destination. */
    onFailed: () => void;
}

/**
 * "Copy to…" of the library's files and folders: chooses the scope and the folder the copy goes to. Works as `CopyToDialog` does for
 * pages: without another choice, the copy gets a folder of its own, and files that the scope has already aren't copied again.
 */
export function CopyAssetsDialog({ open, onOpenChange, selection, onCopied, onFailed }: CopyAssetsDialogProps) {
    const { content, writableScopeIds, lastRegularScopeId, setScopeContent, user } = useContentLibrary();
    const [targetScopeId, setTargetScopeId] = useState<string | null>(() => getDefaultTargetScopeId(writableScopeIds, lastRegularScopeId));
    const [targetFolderId, setTargetFolderId] = useState(newFolderId);
    const [expandedIds, setExpandedIds] = useState<string[]>([]);
    const date = useRef(todayDate()).current;

    const source = content[libraryScopeId];
    const target = targetScopeId != null ? content[targetScopeId] : undefined;
    const assets = getAssetsToCopy(source, selection);
    const check =
        target != null
            ? checkAssets(
                  assets.map((asset) => asset.id),
                  source.assets,
                  target,
              )
            : undefined;
    const missing = check?.missing ?? [];
    // The scope has an older version, or one changed there
    const otherVersionCount = missing.filter((asset) =>
        target?.assets.some((candidate) => candidate.originId === (asset.originId ?? asset.id)),
    ).length;
    const visibleAssets = getEditorContent(source).assets;
    const hiddenCount = missing.filter((asset) => !visibleAssets.includes(asset)).length;
    const folderName = getAssetFolderName(target?.folders ?? [], getAssetSelectionName(source, selection), date);
    const newFolderLabel = `${libraryFolderName} / ${folderName}`;
    const targetFolder = target?.folders.find((folder) => folder.id === targetFolderId);
    const selectedFolder = selection.folderIds.length === 1 ? source.folders.find((folder) => folder.id === selection.folderIds[0]) : undefined;
    const isSingleFolder = selectedFolder != null && selection.assetIds.length === 0;
    const isSingleFile = selection.assetIds.length === 1 && selection.folderIds.length === 0;
    const noun = isSingleFolder ? "folder" : isSingleFile ? "file" : `${selection.assetIds.length + selection.folderIds.length} items`;

    function copy() {
        if (target == null || targetScopeId == null) {
            return;
        }
        const result = copyAssetSelection(source, target, { selection, targetFolderId: targetFolder?.id ?? null, date, editor: user.name });
        setScopeContent(targetScopeId, result.target);
        onCopied(targetScopeId, result);
    }

    return (
        <CopyDialogFrame
            open={open}
            onOpenChange={onOpenChange}
            title={`Copy ${noun} to…`}
            description={
                isSingleFile
                    ? "Create an independent copy of this file in another scope."
                    : isSingleFolder
                      ? `Create independent copies of the files in “${selectedFolder.name}” in another scope.`
                      : "Create independent copies of these items in another scope."
            }
            scopeId={targetScopeId}
            onScopeChange={(scopeId) => {
                setTargetScopeId(scopeId);
                setTargetFolderId(newFolderId);
                setExpandedIds([]);
            }}
            copyLabel={missing.length > 0 ? `Copy ${describeFiles(missing.length)}` : "Copy"}
            canCopy={missing.length > 0}
            onCopy={copy}
            onFailed={onFailed}
        >
            {assets.length === 0 ? (
                <Banner color="info">There are no files in here to copy.</Banner>
            ) : missing.length === 0 ? (
                <p className={styles.assetsAvailable}>
                    <Icon name="check-circle" />
                    {assets.length === 1
                        ? "The file is already available in the destination scope."
                        : `All ${assets.length} files are already available in the destination scope.`}
                </p>
            ) : (
                <>
                    <div className={styles.fieldGroup}>
                        <Typography variant="label">Folder</Typography>
                        <div className={styles.targetTree}>
                            <TreeView
                                key={targetScopeId}
                                aria-label="Folder"
                                nodes={[
                                    { id: newFolderId, label: newFolderLabel, icon: <Icon name="folder-add" /> },
                                    ...folderNodes(target?.folders ?? [], null),
                                ]}
                                expandedIds={expandedIds}
                                onExpandedChange={setExpandedIds}
                                selectedId={targetFolder?.id ?? newFolderId}
                                onSelect={setTargetFolderId}
                            />
                        </div>
                        <Typography variant="small" aria-live="polite" className={styles.optionDescription}>
                            {targetFolder == null ? `Creates the folder “${newFolderLabel}”.` : `Goes into “${targetFolder.name}”.`}
                            {selection.folderIds.length > 0 && " Subfolders are kept."}
                        </Typography>
                    </div>
                    {check != null && check.reused.length > 0 && (
                        <p className={styles.assetsAvailable}>
                            <Icon name="check-circle" />
                            {check.reused.length === 1
                                ? "1 file is already available in the destination scope and won’t be copied again."
                                : `${check.reused.length} files are already available in the destination scope and won’t be copied again.`}
                        </p>
                    )}
                    {otherVersionCount > 0 && (
                        <Banner color="info">
                            {otherVersionCount === 1
                                ? "The destination has another version of 1 file. It stays as it is, and the library’s version is added."
                                : `The destination has other versions of ${otherVersionCount} files. They stay as they are, and the library’s versions are added.`}
                        </Banner>
                    )}
                    {hiddenCount > 0 && (
                        <Banner color="info">
                            {missing.length === 1
                                ? "Editors don’t see this file in the library yet. In the destination, they will see the copy."
                                : `Editors don’t see ${hiddenCount} of these ${missing.length} files in the library yet. In the destination, they will see the copies.`}
                        </Banner>
                    )}
                </>
            )}
        </CopyDialogFrame>
    );
}
