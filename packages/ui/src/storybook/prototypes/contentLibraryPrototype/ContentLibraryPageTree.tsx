import { useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { BulkActionBar, type BulkActionBarAction } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { EmptyState } from "../../../components/emptyState/EmptyState";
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
import { getExpandableTreeNodeIds, TreeView } from "../../../components/treeView/TreeView";
import { TreeViewExpandButtons } from "../../../components/treeViewExpandButtons/TreeViewExpandButtons";
import { Typography } from "../../../components/typography/Typography";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { useContentLibrary } from "./ContentLibraryContext";
import { type ContentPage, findPageTrail, findScope, flattenBlocks, flattenPages, libraryScopeId } from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import { collectAssetIds, countSubpages, getPagesToCopy } from "./copyContent";
import { noWritableScopeReason, useCopyFlow } from "./useCopyFlow";

type PageStatus = "published" | "unpublished";

const statusOf = (page: ContentPage): PageStatus => (page.status === "unpublished" ? "unpublished" : "published");

function removePages(pages: ContentPage[], ids: string[]): ContentPage[] {
    return pages.filter((page) => !ids.includes(page.id)).map((page) => ({ ...page, children: page.children && removePages(page.children, ids) }));
}

function setPageStatus(pages: ContentPage[], ids: string[], status: PageStatus): ContentPage[] {
    return pages.map((page) => ({
        ...page,
        status: ids.includes(page.id) ? status : page.status,
        children: page.children && setPageStatus(page.children, ids, status),
    }));
}

function nameOrCount(pages: ContentPage[]) {
    return pages.length === 1 ? `“${pages[0].label}”` : `${pages.length} pages`;
}

interface PageActions {
    isLibrary: boolean;
    canEdit: boolean;
    canCopy: boolean;
    /** The page at the top of a regular scope, which can't be deleted. */
    homePageId?: string;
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
                        icon={<Icon name="copy-right" />}
                        disabled={!actions.canCopy}
                        disabledReason={noWritableScopeReason}
                        onClick={() => actions.onCopy(page)}
                    />
                )}
            </MenuGroup>
            {actions.canEdit && page.id !== actions.homePageId && (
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
                    <Button startIcon={<Icon name="copy-right" />} disabled={!actions.canCopy} onClick={() => actions.onCopy(page)}>
                        Copy to…
                    </Button>
                )}
            </div>
            {actions.isLibrary && !actions.canCopy && <Banner color="info">{noWritableScopeReason}</Banner>}
        </div>
    );
}

/** Takes the detail's place while several pages are selected: what the bar's actions will act on. */
function SelectionDetail({ selected, pages, onClear }: { selected: ContentPage[]; pages: ContentPage[]; onClear: () => void }) {
    const countOf = (status: PageStatus) => selected.filter((page) => statusOf(page) === status).length;
    const withSubpages = flattenPages(
        getPagesToCopy(
            pages,
            selected.map((page) => page.id),
            true,
        ),
    );
    return (
        <div className={styles.detail}>
            <div className={styles.detailHeader}>
                <Typography variant="section">{`${selected.length} pages selected`}</Typography>
                <Button variant="text" color="secondary" size="small" onClick={onClear}>
                    Clear
                </Button>
            </div>
            <KeyValueList
                items={[
                    { key: "Published", value: countOf("published") },
                    { key: "Unpublished", value: countOf("unpublished") },
                    { key: "Subpages not selected", value: withSubpages.length - selected.length },
                    { key: "Assets", value: collectAssetIds(selected.flatMap((page) => page.blocks)).length },
                ]}
            />
        </div>
    );
}

/**
 * The page tree of the current scope. In the Content Library, every editor can browse it and copy pages into their own scopes; only
 * library admins change it. The bar at the bottom acts on several pages at once, with the actions the user has for a single page.
 */
export function ContentLibraryPageTree() {
    const { scopeId, content, setScopeContent, settings, highlightedPageId } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const scope = findScope(scopeId);
    const isLibrary = scopeId === libraryScopeId;
    const scopeContent = content[scopeId];
    const pages = scopeContent.pages;
    const allPages = flattenPages(pages);
    const [expandedIds, setExpandedIds] = useState(() => [
        ...new Set([...pages.map((page) => page.id), ...(findPageTrail(pages, highlightedPageId ?? "") ?? []).map((page) => page.id)]),
    ]);
    const [selectedId, setSelectedId] = useState<string | undefined>(
        () => (allPages.find((page) => page.id === highlightedPageId) ?? allPages[0])?.id,
    );
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
    const undoToast = useUndoToast({ addToast: copyFlow.addToast });
    const [detailOpen, setDetailOpen] = useState(false);
    const selected = allPages.find((page) => page.id === selectedId) ?? allPages.at(0);
    const canEdit = !isLibrary || settings.role === "libraryAdmin";
    const homePageId = isLibrary ? undefined : pages[0]?.id;
    const checkedPages = allPages.filter((page) => checkedIds.includes(page.id));
    const expandableIds = getExpandableTreeNodeIds(pages);

    function changePages(nextPages: ContentPage[], message: string) {
        undoToast.perform({
            run: () => setScopeContent(scopeId, { ...scopeContent, pages: nextPages }),
            undo: () => setScopeContent(scopeId, scopeContent),
            message,
        });
    }

    function deletePages(deleted: ContentPage[]) {
        const ids = deleted.map((page) => page.id);
        const removedIds = flattenPages(getPagesToCopy(pages, ids, true)).map((page) => page.id);
        const subpages = removedIds.length - ids.length;
        changePages(
            removePages(pages, ids),
            `${nameOrCount(deleted)}${subpages > 0 ? ` and ${subpages} ${subpages === 1 ? "subpage" : "subpages"}` : ""} deleted`,
        );
        setCheckedIds((current) => current.filter((id) => !removedIds.includes(id)));
    }

    function bulkStatusItem(status: PageStatus, label: string, icon: "check" | "eye-off") {
        const eligible = checkedPages.filter((page) => statusOf(page) !== status);
        return (
            <MenuItem
                label={label}
                icon={<Icon name={icon} />}
                disabled={eligible.length === 0}
                disabledReason={`The selected pages are already ${status}`}
                onClick={() => {
                    changePages(
                        setPageStatus(
                            pages,
                            eligible.map((page) => page.id),
                            status,
                        ),
                        `${nameOrCount(eligible)} ${status}`,
                    );
                    setCheckedIds([]);
                }}
            />
        );
    }

    const includesHomePage = homePageId != null && checkedIds.includes(homePageId);
    const bulkActions: BulkActionBarAction[] = [
        ...(isLibrary
            ? [
                  {
                      label: "Copy to…",
                      icon: <Icon name="copy-right" />,
                      disabled: !copyFlow.canCopy,
                      disabledReason: noWritableScopeReason,
                      onClick: () => copyFlow.openCopyDialog({ kind: "pages", pages: checkedPages }, () => setCheckedIds([])),
                  },
              ]
            : []),
        ...(canEdit
            ? [
                  {
                      label: "Status",
                      icon: <Icon name="check-circle" />,
                      open: isStatusMenuOpen,
                      onOpenChange: setIsStatusMenuOpen,
                      menu: (
                          <>
                              {bulkStatusItem("published", "Publish", "check")}
                              {bulkStatusItem("unpublished", "Unpublish", "eye-off")}
                          </>
                      ),
                  },
                  {
                      label: "Delete",
                      icon: <Icon name="trash" />,
                      color: "error" as const,
                      disabled: includesHomePage,
                      disabledReason: includesHomePage ? `“${pages[0].label}” stays at the top` : undefined,
                      onClick: () => deletePages(checkedPages),
                  },
              ]
            : []),
    ];

    const actions: PageActions = {
        isLibrary,
        canEdit,
        canCopy: copyFlow.canCopy,
        homePageId,
        onCopy: (page) => copyFlow.openCopyDialog({ kind: "pages", pages: [page] }),
        onDelete: (page) => deletePages([page]),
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
                    <div className={styles.treeToolbar}>
                        {isLibrary && settings.role === "editor" && (
                            <Banner color="info" icon={<Icon name="lock" />}>
                                You can view and copy the library’s content. Only Library Admins can change it.
                            </Banner>
                        )}
                        <div className={styles.treeControls}>
                            <Checkbox
                                checked={allPages.length > 0 && checkedPages.length === allPages.length}
                                indeterminate={checkedPages.length > 0 && checkedPages.length < allPages.length}
                                disabled={allPages.length === 0}
                                onChange={(checked) => setCheckedIds(checked ? allPages.map((page) => page.id) : [])}
                            >
                                Select all pages
                            </Checkbox>
                            <TreeViewExpandButtons
                                onExpandAll={() => setExpandedIds(expandableIds)}
                                onCollapseAll={() => setExpandedIds([])}
                                expandAllDisabled={expandableIds.every((id) => expandedIds.includes(id))}
                                collapseAllDisabled={expandedIds.length === 0}
                            />
                        </div>
                    </div>
                }
                detail={
                    checkedPages.length > 1 ? (
                        <SelectionDetail selected={checkedPages} pages={pages} onClear={() => setCheckedIds([])} />
                    ) : (
                        selected != null && <PageDetail page={selected} assetCount={collectAssetIds(selected.blocks).length} actions={actions} />
                    )
                }
                detailLabel={checkedPages.length > 1 ? `${checkedPages.length} pages selected` : (selected?.label ?? "Page")}
                detailOpen={detailOpen}
                onDetailOpenChange={setDetailOpen}
            >
                {pages.length === 0 ? (
                    <EmptyState icon={<Icon name="page-search" />} title="No pages yet" description="Pages you create appear here as a tree." />
                ) : (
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
                        checkable
                        checkedIds={checkedIds}
                        onCheckedChange={setCheckedIds}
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
                                            <Icon name="copy-right" />
                                        </IconButton>
                                    )}
                                    <PageActionsMenu page={page} actions={actions} />
                                </span>
                            );
                        }}
                    />
                )}
            </TreeDetailLayout>
            <BulkActionBar count={checkedPages.length} onClear={() => setCheckedIds([])} actions={bulkActions} />
            {copyFlow.element}
        </PageTypeShell>
    );
}
