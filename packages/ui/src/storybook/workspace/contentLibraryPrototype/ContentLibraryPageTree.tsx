import { useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { Button } from "../../../components/button/Button";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { Menu } from "../../../components/menu/Menu";
import { MenuGroup } from "../../../components/menu/MenuGroup";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuLinkItem } from "../../../components/menu/MenuLinkItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { TreeDetailLayout } from "../../../components/treeDetailLayout/TreeDetailLayout";
import { TreeView } from "../../../components/treeView/TreeView";
import { Typography } from "../../../components/typography/Typography";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { useContentLibrary } from "./ContentLibraryContext";
import { type ContentPage, findScope, flattenBlocks, flattenPages, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import { collectAssetIds, countSubpages } from "./copyContent";
import { PrototypeSettings } from "./PrototypeSettings";
import { noWritableScopeReason, useCopyFlow } from "./useCopyFlow";

function removePage(pages: ContentPage[], id: string): ContentPage[] {
    return pages.filter((page) => page.id !== id).map((page) => ({ ...page, children: page.children && removePage(page.children, id) }));
}

interface PageActions {
    isLibrary: boolean;
    canEdit: boolean;
    canCopy: boolean;
    onCopy: (page: ContentPage) => void;
    onDelete: (page: ContentPage) => void;
}

function PageActionsMenu({ page, actions }: { page: ContentPage; actions: PageActions }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton aria-label="Actions" variant="text" color="secondary" size="small">
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuGroup label={page.label}>
                {actions.canEdit ? (
                    <MenuLinkItem label="Edit" icon={<Icon name="edit" />} href={`#page-tree/${page.id}`} />
                ) : (
                    <MenuLinkItem label="View" icon={<Icon name="eye" />} href={`#page-tree/${page.id}`} />
                )}
                {actions.isLibrary && (
                    <MenuItem
                        label="Copy to…"
                        icon={<Icon name="copy" />}
                        disabled={!actions.canCopy}
                        disabledReason={noWritableScopeReason}
                        onClick={() => actions.onCopy(page)}
                    />
                )}
            </MenuGroup>
            {actions.canEdit && (
                <>
                    <MenuSeparator />
                    <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={() => actions.onDelete(page)} />
                </>
            )}
        </Menu>
    );
}

function PageDetail({ page, assetCount, actions }: { page: ContentPage; assetCount: number; actions: PageActions }) {
    const subpages = countSubpages(page);
    return (
        <div className={styles.detail}>
            <div className={styles.detailHeader}>
                <Typography variant="section">{page.label}</Typography>
                <PageActionsMenu page={page} actions={actions} />
            </div>
            <KeyValueList
                items={[
                    { key: "Status", value: <StatusIndicator status={page.status ?? "published"} /> },
                    { key: "Path", value: page.path },
                    { key: "Subpages", value: subpages },
                    { key: "Blocks", value: flattenBlocks(page.blocks).length },
                    { key: "Assets", value: assetCount },
                ]}
            />
            <div className={styles.detailActions}>
                <Button
                    variant="outlined"
                    color="secondary"
                    startIcon={<Icon name={actions.canEdit ? "edit" : "eye"} />}
                    href={`#page-tree/${page.id}`}
                >
                    {actions.canEdit ? "Edit" : "View"}
                </Button>
                {actions.isLibrary && (
                    <Button startIcon={<Icon name="copy" />} disabled={!actions.canCopy} onClick={() => actions.onCopy(page)}>
                        Copy to…
                    </Button>
                )}
            </div>
            {actions.isLibrary && !actions.canCopy && <Banner color="info">{noWritableScopeReason}</Banner>}
        </div>
    );
}

/**
 * The page tree of the current scope. In the Content Library, every editor can browse it and copy pages into their own scopes; only
 * library editors change it.
 */
export function ContentLibraryPageTree() {
    const { scopeId, content, setScopeContent, settings } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const scope = findScope(scopeId);
    const isLibrary = scopeId === libraryScopeId;
    const scopeContent = content[scopeId];
    const pages = scopeContent.pages;
    const allPages = flattenPages(pages);
    const [expandedIds, setExpandedIds] = useState(() => pages.map((page) => page.id));
    const [selectedId, setSelectedId] = useState<string | undefined>(allPages[0]?.id);
    const [detailOpen, setDetailOpen] = useState(false);
    const selected = allPages.find((page) => page.id === selectedId);
    const canEdit = !isLibrary || settings.role === "libraryEditor";

    const actions: PageActions = {
        isLibrary,
        canEdit,
        canCopy: copyFlow.canCopy,
        onCopy: (page) => copyFlow.openCopyDialog({ kind: "page", page }),
        onDelete: (page) => setScopeContent(scopeId, { ...scopeContent, pages: removePage(pages, page.id) }),
    };

    return (
        <PageTypeShell currentId="page-tree">
            <TreeDetailLayout
                header={
                    <PageHeader
                        eyebrow={`${scope.label} · ${allPages.length} pages`}
                        title={isLibrary ? "Content Library" : "Page tree"}
                        subtitle={
                            isLibrary
                                ? "Pages and blocks provided centrally. Copy them into your scope and edit them there independently."
                                : `${allPages.filter((page) => page.status === "unpublished").length} drafts`
                        }
                        primaryAction={canEdit ? { label: "New page", icon: <Icon name="plus" /> } : undefined}
                    />
                }
                toolbar={
                    isLibrary ? (
                        <div className={styles.libraryToolbar}>
                            {settings.role === "editor" && (
                                <Banner color="info" icon={<Icon name="lock" />}>
                                    You can view and copy the library’s content. Only library editors can change it.
                                </Banner>
                            )}
                            <PrototypeSettings />
                        </div>
                    ) : undefined
                }
                detail={selected != null && <PageDetail page={selected} assetCount={collectAssetIds(selected.blocks).length} actions={actions} />}
                detailLabel={selected?.label ?? "Page"}
                detailOpen={detailOpen}
                onDetailOpenChange={setDetailOpen}
            >
                <TreeView
                    aria-label="Pages"
                    className={styles.pageTree}
                    nodes={pages}
                    expandedIds={expandedIds}
                    onExpandedChange={setExpandedIds}
                    selectedId={selected?.id}
                    onSelect={(id) => {
                        setSelectedId(id);
                        setDetailOpen(true);
                    }}
                    onOpen={(id) => {
                        window.location.hash = `page-tree/${id}`;
                    }}
                    renderActions={(node) => {
                        const page = allPages.find((candidate) => candidate.id === node.id);
                        if (page == null) {
                            return null;
                        }
                        return (
                            <span className={styles.rowButtons}>
                                {isLibrary && (
                                    <IconButton
                                        aria-label={`Copy “${page.label}” to…`}
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        disabled={!copyFlow.canCopy}
                                        onClick={() => actions.onCopy(page)}
                                    >
                                        <Icon name="copy" />
                                    </IconButton>
                                )}
                                <PageActionsMenu page={page} actions={actions} />
                            </span>
                        );
                    }}
                />
            </TreeDetailLayout>
            {copyFlow.element}
        </PageTypeShell>
    );
}
