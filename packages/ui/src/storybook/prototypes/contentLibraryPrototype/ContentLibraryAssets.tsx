import { useState } from "react";

import { AssetThumbnail } from "../../../components/assetThumbnail/AssetThumbnail";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { TreeDetailLayout } from "../../../components/treeDetailLayout/TreeDetailLayout";
import { type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { useContentLibrary } from "./ContentLibraryContext";
import { type AssetFolder, findScope } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";

const allAssetsId = "all";

function folderNodes(folders: AssetFolder[], parentId: string | null): TreeNode[] {
    return folders
        .filter((folder) => folder.parentId === parentId)
        .map((folder) => {
            const children = folderNodes(folders, folder.id);
            return { id: folder.id, label: folder.name, type: "folder", children: children.length > 0 ? children : undefined };
        });
}

/**
 * The asset folders of the current scope, to see where a copy from the library put its assets: `Content Library / {name} – {date}`.
 */
export function ContentLibraryAssets() {
    const { scopeId, content } = useContentLibrary();
    const { assets, folders } = content[scopeId];
    const [selectedId, setSelectedId] = useState(allAssetsId);
    const [expandedIds, setExpandedIds] = useState(() => folders.filter((folder) => folder.parentId == null).map((folder) => folder.id));
    const shown = selectedId === allAssetsId ? assets : assets.filter((asset) => asset.folderId === selectedId);
    const folder = folders.find((candidate) => candidate.id === selectedId);

    return (
        <PageTypeShell currentId="assets">
            <TreeDetailLayout header={<PageHeader eyebrow={`${findScope(scopeId).label} · ${assets.length} assets`} title="Assets" />} detail={null}>
                <div className={styles.assets}>
                    <TreeView
                        aria-label="Folders"
                        className={styles.assetFolders}
                        nodes={[{ id: allAssetsId, label: "All assets", icon: <Icon name="images" /> }, ...folderNodes(folders, null)]}
                        expandedIds={expandedIds}
                        onExpandedChange={setExpandedIds}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                    />
                    {shown.length === 0 ? (
                        <EmptyState
                            icon={<Icon name="images" />}
                            title={folder != null ? `“${folder.name}” has no assets of its own` : "No assets yet"}
                        />
                    ) : (
                        <ul className={styles.assetGrid} aria-label={folder?.name ?? "All assets"}>
                            {shown.map((asset) => (
                                <li key={asset.id}>
                                    <AssetThumbnail
                                        type={asset.kind}
                                        src={asset.kind === "document" ? undefined : asset.src}
                                        fileType={asset.kind === "document" ? "PDF" : undefined}
                                        title={asset.name}
                                        meta={folders.find((candidate) => candidate.id === asset.folderId)?.name ?? "No folder"}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </TreeDetailLayout>
        </PageTypeShell>
    );
}
