import { useState } from "react";

import { Banner } from "../../../components/banner/Banner";
import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { TreeDetailLayout } from "../../../components/treeDetailLayout/TreeDetailLayout";
import { getExpandableTreeNodeIds, type TreeNode, TreeView } from "../../../components/treeView/TreeView";
import { TreeViewExpandButtons } from "../../../components/treeViewExpandButtons/TreeViewExpandButtons";
import { Typography } from "../../../components/typography/Typography";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import type { SitePage } from "../cmsPrototype/cmsData";
import { CmsPageTree, collectVisibleIds } from "../cmsPrototype/CmsPageTree";
import { useContentLibrary } from "./ContentLibraryContext";
import {
    type ContentPage,
    findPageTrail,
    findScope,
    flattenBlocks,
    flattenPages,
    getPublishedPages,
    isPublished,
    libraryScopeId,
} from "./contentLibraryData";
import styles from "./contentLibraryPrototype.module.scss";
import { collectAssetIds, getPagesToCopy } from "./copyContent";
import { noWritableScopeReason, useCopyFlow } from "./useCopyFlow";

function describeLibraryVisibility(page: SitePage, ancestors: SitePage[]) {
    if (page.status === "archived") {
        return "Archived – restore it first.";
    }
    if (!isPublished(page)) {
        return "Only Library Admins see it.";
    }
    const hiddenBy = ancestors.find((ancestor) => !isPublished(ancestor));
    return hiddenBy != null ? `Editors see it once “${hiddenBy.label}” is published too.` : "Editors see it and can copy it.";
}

/** The page tree of the CMS with the pages of the current scope, for everyone who can edit them. */
function EditablePageTree() {
    const { scopeId, content, highlightedPageId, user } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const isLibrary = scopeId === libraryScopeId;
    const { pages } = content[scopeId];
    const allPages = flattenPages(pages);
    const visibleCount = flattenPages(getPublishedPages(pages)).length;
    const treeProps = {
        // This prototype has only its sample content
        scenario: "default" as const,
        scopeLabel: findScope(scopeId).label,
        initialExpandedIds: [
            ...new Set([...pages.map((page) => page.id), ...(findPageTrail(pages, highlightedPageId ?? "") ?? []).map((page) => page.id)]),
        ],
        initialSelectedId: allPages.some((page) => page.id === highlightedPageId) ? (highlightedPageId ?? undefined) : allPages.at(0)?.id,
        copyScopes: [],
        userName: user.name,
        addToast: copyFlow.addToast,
    };

    return (
        <>
            {isLibrary ? (
                <CmsPageTree
                    {...treeProps}
                    title="Content Library"
                    subtitle={`Editors see ${visibleCount} of ${allPages.length} pages: those published together with the pages above them.`}
                    hasHomePage={false}
                    describeVisibility={describeLibraryVisibility}
                    copyTo={{
                        disabled: !copyFlow.canCopy,
                        disabledReason: noWritableScopeReason,
                        onCopy: (pageIds, onCopied) =>
                            copyFlow.openCopyDialog({ kind: "pages", pages: allPages.filter((page) => pageIds.includes(page.id)) }, onCopied),
                    }}
                />
            ) : (
                <CmsPageTree {...treeProps} />
            )}
            {copyFlow.element}
        </>
    );
}

function LibraryPageDetail({
    page,
    subpageCount,
    canCopy,
    onCopy,
}: {
    page: ContentPage;
    subpageCount: number;
    canCopy: boolean;
    onCopy: () => void;
}) {
    return (
        <Panel title="Selected">
            <div className={styles.detail}>
                <Typography variant="section">{page.label}</Typography>
                <div className={styles.detailActions}>
                    <Button startIcon={<Icon name="copy-right" />} disabled={!canCopy} onClick={onCopy}>
                        Copy to…
                    </Button>
                    <Button variant="outlined" color="secondary" startIcon={<Icon name="eye" />} href={`#page-tree/${page.id}`}>
                        View
                    </Button>
                </div>
                {!canCopy && <Banner color="info">{noWritableScopeReason}</Banner>}
                <KeyValueList
                    items={[
                        { key: "Path", value: page.path },
                        { key: "Subpages", value: subpageCount },
                        { key: "Blocks", value: flattenBlocks(page.blocks).length },
                        { key: "Assets", value: collectAssetIds(page.blocks).length },
                    ]}
                />
            </div>
        </Panel>
    );
}

/** Takes the detail's place while several pages are selected: what "Copy to…" in the bar will act on. */
function SelectionDetail({ selected, pages, onClear }: { selected: ContentPage[]; pages: ContentPage[]; onClear: () => void }) {
    const selectedIds = selected.map((page) => page.id);
    return (
        <Panel
            title={`${selected.length} pages selected`}
            actions={
                <Button variant="text" color="secondary" size="small" onClick={onClear}>
                    Clear
                </Button>
            }
        >
            <KeyValueList
                items={[
                    { key: "Subpages not selected", value: flattenPages(getPagesToCopy(pages, selectedIds, true)).length - selected.length },
                    { key: "Assets", value: collectAssetIds(selected.flatMap((page) => page.blocks)).length },
                ]}
            />
        </Panel>
    );
}

// Editors see only published pages, so the status would say the same on every row
function withoutStatus(pages: ContentPage[]): TreeNode[] {
    return pages.map((page) => ({ ...page, status: undefined, children: page.children && withoutStatus(page.children) }));
}

/** The library's published pages, for editors: they browse them and copy them into their own scopes. */
function ReadOnlyLibraryTree() {
    const { content } = useContentLibrary();
    const copyFlow = useCopyFlow();
    const { pages } = content[libraryScopeId];
    const allPages = flattenPages(pages);
    const [search, setSearch] = useState("");
    const [expandedIds, setExpandedIds] = useState(() => pages.map((page) => page.id));
    const [selectedId, setSelectedId] = useState(allPages.at(0)?.id);
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    const [detailOpen, setDetailOpen] = useState(false);
    const selected = allPages.find((page) => page.id === selectedId) ?? allPages.at(0);
    const checkedPages = allPages.filter((page) => checkedIds.includes(page.id));
    const expandableIds = getExpandableTreeNodeIds(pages);
    const query = search.trim().toLowerCase();
    const matchesSearch = query !== "" ? (node: TreeNode) => node.label.toLowerCase().includes(query) : undefined;
    const visibleIds = collectVisibleIds(pages, expandedIds, matchesSearch);
    const checkedVisibleCount = visibleIds.filter((id) => checkedIds.includes(id)).length;
    const copyPage = (page: ContentPage) => copyFlow.openCopyDialog({ kind: "pages", pages: [page] });

    return (
        <PageTypeShell currentId="page-tree">
            <TreeDetailLayout
                header={
                    <PageHeader
                        eyebrow={`${findScope(libraryScopeId).label} · ${allPages.length} pages`}
                        title="Content Library"
                        subtitle="Pages and blocks provided centrally. Copy them into your scope and edit them there independently."
                    />
                }
                toolbar={
                    <div className={styles.treeToolbar}>
                        <Banner color="info" icon={<Icon name="lock" />}>
                            You can view and copy the library’s published content. Only Library Admins can change it.
                        </Banner>
                        <FilterBar
                            searchValue={search}
                            onSearchChange={setSearch}
                            labels={{ search: "Filter pages", searchPlaceholder: "Filter pages" }}
                            start={
                                <Checkbox
                                    aria-label="Select all visible pages"
                                    checked={visibleIds.length > 0 && checkedVisibleCount === visibleIds.length}
                                    indeterminate={checkedVisibleCount > 0 && checkedVisibleCount < visibleIds.length}
                                    disabled={visibleIds.length === 0}
                                    onChange={(checked) =>
                                        setCheckedIds((current) =>
                                            checked ? [...new Set([...current, ...visibleIds])] : current.filter((id) => !visibleIds.includes(id)),
                                        )
                                    }
                                />
                            }
                            actions={
                                <TreeViewExpandButtons
                                    onExpandAll={() => setExpandedIds(expandableIds)}
                                    onCollapseAll={() => setExpandedIds([])}
                                    expandAllDisabled={expandableIds.every((id) => expandedIds.includes(id))}
                                    collapseAllDisabled={expandedIds.length === 0}
                                />
                            }
                        />
                    </div>
                }
                detail={
                    checkedPages.length > 1 ? (
                        <SelectionDetail selected={checkedPages} pages={pages} onClear={() => setCheckedIds([])} />
                    ) : (
                        selected != null && (
                            <LibraryPageDetail
                                page={selected}
                                subpageCount={flattenPages(selected.children ?? []).length}
                                canCopy={copyFlow.canCopy}
                                onCopy={() => copyPage(selected)}
                            />
                        )
                    )
                }
                detailLabel={checkedPages.length > 1 ? `${checkedPages.length} pages selected` : (selected?.label ?? "Page")}
                detailOpen={detailOpen}
                onDetailOpenChange={setDetailOpen}
            >
                {visibleIds.length === 0 ? (
                    <EmptyState
                        icon={<Icon name="page-search" />}
                        title={query !== "" ? `No page is called “${search.trim()}”` : "Nothing published yet"}
                        description={query !== "" ? undefined : "Pages appear here once a Library Admin publishes them."}
                    />
                ) : (
                    <TreeView
                        aria-label="Pages"
                        className={styles.pageTree}
                        nodes={withoutStatus(pages)}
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
                        filter={matchesSearch}
                        renderActions={(node) => {
                            const page = allPages.find((candidate) => candidate.id === node.id);
                            return (
                                page != null && (
                                    <IconButton
                                        aria-label={`Copy “${page.label}” to…`}
                                        variant="text"
                                        color="secondary"
                                        size="small"
                                        disabled={!copyFlow.canCopy}
                                        onClick={() => copyPage(page)}
                                    >
                                        <Icon name="copy-right" />
                                    </IconButton>
                                )
                            );
                        }}
                    />
                )}
            </TreeDetailLayout>
            <BulkActionBar
                count={checkedPages.length}
                onClear={() => setCheckedIds([])}
                actions={[
                    {
                        label: "Copy to…",
                        icon: <Icon name="copy-right" />,
                        disabled: !copyFlow.canCopy,
                        disabledReason: noWritableScopeReason,
                        onClick: () => copyFlow.openCopyDialog({ kind: "pages", pages: checkedPages }, () => setCheckedIds([])),
                    },
                ]}
            />
            {copyFlow.element}
        </PageTypeShell>
    );
}

/**
 * The page tree of the current scope: the CMS's page tree where the user can edit, which in the library only Library Admins can.
 * Editors get the library's published pages to copy.
 */
export function ContentLibraryPageTree() {
    const { scopeId, settings } = useContentLibrary();
    return scopeId === libraryScopeId && settings.role === "editor" ? <ReadOnlyLibraryTree /> : <EditablePageTree />;
}
