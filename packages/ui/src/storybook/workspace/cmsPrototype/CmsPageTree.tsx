import { type ReactElement, useState } from "react";

import { Avatar } from "../../../components/avatar/Avatar";
import { BulkActionBar, type BulkActionBarAction } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { Checkbox } from "../../../components/checkbox/Checkbox";
import { CopyField } from "../../../components/copyField/CopyField";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { IconButton } from "../../../components/iconButton/IconButton";
import { useKeyboardShortcutPlatform } from "../../../components/keyboardShortcut/keyboardShortcutPlatform";
import { matchesKeyboardShortcut } from "../../../components/keyboardShortcut/useKeyboardShortcut";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { LinkedContent } from "../../../components/linkedContent/LinkedContent";
import { Menu } from "../../../components/menu/Menu";
import { MenuGroup } from "../../../components/menu/MenuGroup";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuLinkItem } from "../../../components/menu/MenuLinkItem";
import { MenuRadioGroup } from "../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { MenuSubmenu } from "../../../components/menu/MenuSubmenu";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { Switch } from "../../../components/switch/Switch";
import { ToastViewport } from "../../../components/toast/ToastViewport";
import { useToasts } from "../../../components/toast/useToasts";
import { TreeDetailLayout } from "../../../components/treeDetailLayout/TreeDetailLayout";
import { getExpandableTreeNodeIds, type TreeNode, TreeView, type TreeViewMove } from "../../../components/treeView/TreeView";
import { TreeViewExpandButtons } from "../../../components/treeViewExpandButtons/TreeViewExpandButtons";
import { Typography } from "../../../components/typography/Typography";
import { useUndoToast } from "../../../components/undoToast/useUndoToast";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { type Scenario, ScenarioContent, useScenario } from "../../scenario";
import { type ContentStatus, contentStatuses, flattenPages, isContentStatus, newsArticles, type SitePage } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { type CmsPageAction, useCmsScope } from "./CmsScopeContext";
import { useCmsSite } from "./CmsSiteContext";
import { MovePageDialog } from "./MovePageDialog";
import { NewPageDialog } from "./NewPageDialog";
import { PageSettingsDialog } from "./PageSettingsDialog";
import {
    addChild,
    changePageSettings,
    duplicatePages,
    findInTree,
    findRedirectedPaths,
    findTrail,
    movePages,
    type PageSettings,
    pastePages,
    type PathChange,
    redirectingPathChanges,
    redirectsAfterPathChanges,
    removePages,
    setStatus,
    templateFor,
    updatePages,
    withDescendantIds,
} from "./pageTreeState";

const statusFilters: { value: ContentStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

const statusLabels: Record<ContentStatus, string> = { published: "Published", unpublished: "Unpublished", archived: "Archived" };

const otherScopes = ["Germany · German", "Switzerland · German", "Switzerland · French"];

function statusOf(page: TreeNode): ContentStatus {
    return page.status === "archived" || page.status === "unpublished" ? page.status : "published";
}

function countDescendants(page: TreeNode): number {
    return (page.children ?? []).reduce((count, child) => count + 1 + countDescendants(child), 0);
}

function describePages(count: number, noun = "page") {
    return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

function nameOrCount(pages: SitePage[]) {
    return pages.length === 1 ? `“${pages[0].label}”` : describePages(pages.length);
}

function withRedirectCount(message: string, pathChanges: PathChange[]) {
    const count = pathChanges.length;
    return count > 0 ? `${message}, ${count === 1 ? "1 redirect" : `${count} redirects`} created` : message;
}

let newPageCounter = 0;

/** The actions on one page, in its row's menu and in the detail card's menu. */
interface PageActions {
    onAddSubpage: (page: SitePage) => void;
    onPreview: (page: SitePage) => void;
    onDuplicate: (page: SitePage) => void;
    onCopy: (page: SitePage) => void;
    onPaste: (page: SitePage) => void;
    onMove: (page: SitePage) => void;
    onSettings: (page: SitePage) => void;
    onStatusChange: (page: SitePage, status: ContentStatus) => void;
    onMenuVisibilityChange: (page: SitePage, hiddenInMenu: boolean) => void;
    onDelete: (page: SitePage) => void;
    copiedCount: number;
    /** The home page stays at the top of the site: it can't be moved, archived or deleted. */
    homePageId: string | undefined;
}

interface PageActionsMenuProps {
    page: SitePage;
    actions: PageActions;
    trigger: ReactElement;
    /** Shows the page's detail without leaving the tree, which keyboard users reach no other way on narrow windows: Enter opens the editor. */
    onShowDetail?: (page: SitePage) => void;
}

function ScopePageActionItems({ page, scopeActions }: { page: SitePage; scopeActions: CmsPageAction[] }) {
    return scopeActions.map((action) => (
        <MenuItem
            key={action.label}
            label={action.label}
            icon={<Icon name={action.icon} />}
            disabled={action.disabled}
            disabledReason={action.disabledReason}
            onClick={() => action.onClick([page])}
        />
    ));
}

function PageActionsMenu({ page, actions, trigger, onShowDetail }: PageActionsMenuProps) {
    const [open, setOpen] = useState(false);
    const scope = useCmsScope();
    const status = statusOf(page);
    const isHomePage = page.id === actions.homePageId;
    const scopeActions = scope?.pageActions ?? [];
    if (scope?.readOnly) {
        return (
            <Menu open={open} onOpenChange={setOpen} placement="bottom-end" trigger={trigger}>
                <MenuGroup label={page.label}>
                    <MenuLinkItem label="View" icon={<Icon name="eye" />} href={`#page-tree/${page.id}`} />
                    {onShowDetail != null && <MenuItem label="Details" icon={<Icon name="info" />} onClick={() => onShowDetail(page)} />}
                    <ScopePageActionItems page={page} scopeActions={scopeActions} />
                </MenuGroup>
            </Menu>
        );
    }
    return (
        <Menu open={open} onOpenChange={setOpen} placement="bottom-end" trigger={trigger}>
            <MenuGroup label={page.label}>
                <MenuLinkItem label="Edit" icon={<Icon name="edit" />} href={`#page-tree/${page.id}`} />
                {onShowDetail != null && <MenuItem label="Details" icon={<Icon name="info" />} onClick={() => onShowDetail(page)} />}
                <MenuItem label="Settings…" icon={<Icon name="gear" />} onClick={() => actions.onSettings(page)} />
                <MenuItem label="Preview" icon={<Icon name="eye" />} onClick={() => actions.onPreview(page)} />
                <MenuItem label="Add subpage" icon={<Icon name="plus" />} onClick={() => actions.onAddSubpage(page)} />
                {!isHomePage && <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={() => actions.onDuplicate(page)} />}
                {!isHomePage && <MenuItem label="Copy" icon={<Icon name="copy" />} keyboardShortcut="mod+c" onClick={() => actions.onCopy(page)} />}
                {actions.copiedCount > 0 && (
                    <MenuItem
                        label={`Paste (${actions.copiedCount})`}
                        icon={<Icon name="paste-add" />}
                        keyboardShortcut="mod+v"
                        onClick={() => actions.onPaste(page)}
                    />
                )}
                {!isHomePage && <MenuItem label="Move…" icon={<Icon name="page-move" />} onClick={() => actions.onMove(page)} />}
                <ScopePageActionItems page={page} scopeActions={scopeActions} />
            </MenuGroup>
            <MenuSeparator />
            {status === "published" && (
                <MenuItem label="Unpublish" icon={<Icon name="eye-off" />} onClick={() => actions.onStatusChange(page, "unpublished")} />
            )}
            {status === "unpublished" && (
                <MenuItem label="Publish" icon={<Icon name="check" />} onClick={() => actions.onStatusChange(page, "published")} />
            )}
            {status === "archived" ? (
                <MenuItem label="Restore" icon={<Icon name="restore" />} onClick={() => actions.onStatusChange(page, "unpublished")} />
            ) : (
                !isHomePage && <MenuItem label="Archive" icon={<Icon name="archive" />} onClick={() => actions.onStatusChange(page, "archived")} />
            )}
            {!isHomePage && <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={() => actions.onDelete(page)} />}
        </Menu>
    );
}

/** The status at the end of a tree row, with a menu to change it right there. */
function PageStatusMenu({ page, isHomePage, onChange }: { page: SitePage; isHomePage: boolean; onChange: (status: ContentStatus) => void }) {
    const [open, setOpen] = useState(false);
    const status = statusOf(page);
    const statuses = contentStatuses.filter((value) => !isHomePage || value !== "archived" || status === "archived");
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <button type="button" className={styles.statusTrigger} aria-label={`Status of “${page.label}”: ${statusLabels[status]}`}>
                    <StatusIndicator status={status} decorative />
                    <span className={styles.statusText}>{statusLabels[status]}</span>
                    <span className={styles.statusChevron}>
                        <Icon name="chevron-down" />
                    </span>
                </button>
            }
        >
            <MenuGroup label="Status">
                <MenuRadioGroup
                    value={status}
                    onChange={(value) => {
                        if (isContentStatus(value)) {
                            onChange(value);
                        }
                    }}
                >
                    {statuses.map((value) => (
                        <MenuRadioItem key={value} value={value} label={statusLabels[value]} icon={<StatusIndicator status={value} decorative />} />
                    ))}
                </MenuRadioGroup>
            </MenuGroup>
        </Menu>
    );
}

function PageDetail({ page, pages, actions }: { page: SitePage; pages: SitePage[]; actions: PageActions }) {
    const scope = useCmsScope();
    const readOnly = scope?.readOnly === true;
    const trail = findTrail(pages, page.id) ?? [];
    const isLink = page.type === "link";
    const status = statusOf(page);
    const editor = page.editor ?? "Anna Klein";
    return (
        <Panel
            title="Selected"
            actions={
                <PageActionsMenu
                    page={page}
                    actions={actions}
                    trigger={
                        <IconButton aria-label={`Actions for “${page.label}”`} variant="text" color="secondary">
                            <Icon name="more-horizontal" />
                        </IconButton>
                    }
                />
            }
        >
            <div className={styles.detail}>
                <div className={styles.detailHeading}>
                    <Typography variant="label">{trail.length > 0 ? trail.map((ancestor) => ancestor.label).join(" › ") : "Root"}</Typography>
                    <h3 className={styles.detailTitle}>{page.label}</h3>
                    <CopyField value={isLink ? (page.path ?? "") : `example.com${page.path ?? ""}`} />
                </div>
                <div className={styles.detailActions}>
                    {readOnly ? (
                        <Button variant="outlined" color="secondary" startIcon={<Icon name="eye" />} href={`#page-tree/${page.id}`}>
                            View
                        </Button>
                    ) : (
                        <>
                            <Button startIcon={<Icon name="edit" />} href={`#page-tree/${page.id}`}>
                                Edit
                            </Button>
                            <Button variant="outlined" color="secondary" startIcon={<Icon name="eye" />} onClick={() => actions.onPreview(page)}>
                                Preview
                            </Button>
                            <Button variant="outlined" color="secondary" startIcon={<Icon name="gear" />} onClick={() => actions.onSettings(page)}>
                                Settings
                            </Button>
                        </>
                    )}
                    {scope?.pageActions?.map((action) => (
                        <Button
                            key={action.label}
                            variant={readOnly ? "contained" : "outlined"}
                            color={readOnly ? undefined : "secondary"}
                            startIcon={<Icon name={action.icon} />}
                            disabled={action.disabled}
                            onClick={() => action.onClick([page])}
                        >
                            {action.label}
                        </Button>
                    ))}
                </div>
                {!readOnly && (
                    <>
                        <Switch
                            checked={status === "published"}
                            disabled={status === "archived"}
                            onChange={(published) => actions.onStatusChange(page, published ? "published" : "unpublished")}
                            description={
                                status === "published"
                                    ? "Live at the address above."
                                    : status === "archived"
                                      ? "Archived – restore it first."
                                      : "Only visible in the admin."
                            }
                        >
                            Published
                        </Switch>
                        <Switch
                            checked={page.hiddenInMenu !== true}
                            onChange={(shown) => actions.onMenuVisibilityChange(page, !shown)}
                            description={page.hiddenInMenu === true ? "Reachable only by its address." : "Listed in the main navigation."}
                        >
                            Show in menu
                        </Switch>
                    </>
                )}
                {status === "archived" && (
                    <Button
                        variant="outlined"
                        color="secondary"
                        size="small"
                        startIcon={<Icon name="restore" />}
                        className={styles.restoreButton}
                        onClick={() => actions.onStatusChange(page, "unpublished")}
                    >
                        Restore page
                    </Button>
                )}
                <KeyValueList
                    items={[
                        ...(scope?.onlyPublished ? [] : [{ key: "Status", value: <StatusIndicator status={status} /> }]),
                        { key: "Template", value: isLink ? "External link" : (page.template ?? "Content page") },
                        {
                            key: "Changed",
                            value: (
                                <span className={styles.changedBy}>
                                    <Avatar name={editor} size="small" />
                                    {page.edited ?? "3 days ago"} by {editor}
                                </span>
                            ),
                        },
                        { key: "Subpages", value: countDescendants(page) },
                    ]}
                />
                {page.id === "newsroom" && (
                    <LinkedContent
                        href="#news"
                        icon={<Icon name="news" />}
                        title="News"
                        description={`${newsArticles.filter((article) => article.status === "published").length} articles are shown here`}
                    />
                )}
            </div>
        </Panel>
    );
}

/** Takes the detail card's place while several pages are selected: what the bar's actions will act on. */
function SelectionDetail({
    selected,
    pages,
    onRemove,
    onClear,
}: {
    selected: SitePage[];
    pages: SitePage[];
    onRemove: (id: string) => void;
    onClear: () => void;
}) {
    const scope = useCmsScope();
    const countOf = (status: ContentStatus) => selected.filter((page) => statusOf(page) === status).length;
    const subpages =
        withDescendantIds(
            pages,
            selected.map((page) => page.id),
        ).length - selected.length;
    return (
        <Panel
            title={`${selected.length} pages selected`}
            actions={
                <Button variant="text" color="secondary" size="small" onClick={onClear}>
                    Clear
                </Button>
            }
        >
            <div className={styles.detail}>
                <KeyValueList
                    items={[
                        ...(scope?.onlyPublished ? [] : contentStatuses).map((status) => ({
                            key: statusLabels[status],
                            value: <StatusIndicator status={status}>{String(countOf(status))}</StatusIndicator>,
                        })),
                        ...(scope?.readOnly ? [] : [{ key: "Hidden in menu", value: selected.filter((page) => page.hiddenInMenu === true).length }]),
                        { key: "Subpages below", value: subpages },
                    ]}
                />
                <ul className={styles.selectionList} aria-label="Selected pages">
                    {selected.map((page) => (
                        <li key={page.id} className={styles.selectionItem}>
                            <span className={styles.selectionName}>
                                <span>{page.label}</span>
                                <span className={styles.selectionPath}>{page.path}</span>
                            </span>
                            <IconButton
                                aria-label={`Remove “${page.label}” from the selection`}
                                variant="text"
                                color="secondary"
                                size="small"
                                onClick={() => onRemove(page.id)}
                            >
                                <Icon name="close" />
                            </IconButton>
                        </li>
                    ))}
                </ul>
                <Typography variant="small">
                    The bar below acts on all of them.
                    {subpages > 0 && scope?.readOnly !== true ? ` Delete also removes the ${describePages(subpages, "subpage")} below.` : ""}
                </Typography>
            </div>
        </Panel>
    );
}

/** The rows a person sees: all pages of expanded parents, or, while filtering, the pages that match. */
function hasMatch(page: SitePage, matches: (page: SitePage) => boolean): boolean {
    return matches(page) || (page.children ?? []).some((child) => hasMatch(child, matches));
}

/** The pages the tree shows, by its rules: while filtering, a matching page shows its children only when it's expanded. */
function collectVisibleIds(pages: SitePage[], expandedIds: string[], matches: ((page: SitePage) => boolean) | undefined): string[] {
    return pages.flatMap((page) => {
        if (matches != null && !hasMatch(page, matches)) {
            return [];
        }
        const isMatch = matches == null || matches(page);
        const isExpanded = expandedIds.includes(page.id) || !isMatch;
        return [...(isMatch ? [page.id] : []), ...(isExpanded ? collectVisibleIds(page.children ?? [], expandedIds, matches) : [])];
    });
}

function withCounts(nodes: SitePage[]): TreeNode[] {
    // The status shows as text with its menu at the end of the row instead of the tree's dot
    return nodes.map((page) => ({
        ...page,
        status: undefined,
        count: page.children != null && page.children.length > 0 ? countDescendants(page) : undefined,
        children: page.children && withCounts(page.children),
    }));
}

/** The pages the website shows: a page that isn't published leaves out its subpages too. */
function publishedPages(pages: SitePage[]): SitePage[] {
    return pages
        .filter((page) => statusOf(page) === "published")
        .map((page) => ({ ...page, children: page.children && publishedPages(page.children) }));
}

export function CmsPageTree() {
    const scenario = useScenario();
    return <PageTreeEditor key={scenario} scenario={scenario} />;
}

function PageTreeEditor({ scenario }: { scenario: Scenario }) {
    const { pages: sitePages, setPages, redirects, setRedirects } = useCmsSite();
    const scope = useCmsScope();
    const readOnly = scope?.readOnly === true;
    const onlyPublished = scope?.onlyPublished === true;
    const pages = onlyPublished ? publishedPages(sitePages) : sitePages;
    const [moveDialog, setMoveDialog] = useState<{ key: number; open: boolean; ids: string[] }>({ key: 0, open: false, ids: [] });
    const [settingsDialog, setSettingsDialog] = useState<{ key: number; open: boolean; id: string | null }>({ key: 0, open: false, id: null });
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<ContentStatus | "all">("all");
    // Another scope has other pages, so it opens with its top level expanded and its first page selected
    const [expandedIds, setExpandedIds] = useState(() => (scope != null ? pages.map((page) => page.id) : ["home", "products"]));
    const [selectedId, setSelectedId] = useState(() => (scope != null ? (pages[0]?.id ?? "") : "products"));
    const [detailOpen, setDetailOpen] = useState(false);
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    // The checks at the time the row's Details action asked for one page; any change of the checks shows their summary again
    const [pageDetailCheckedIds, setPageDetailCheckedIds] = useState<string[]>();
    const showDetail = (id: string) => {
        setSelectedId(id);
        setDetailOpen(true);
        setPageDetailCheckedIds(undefined);
    };
    const showPageDetail = (id: string) => {
        showDetail(id);
        setPageDetailCheckedIds(checkedIds);
    };
    const [copiedIds, setCopiedIds] = useState<string[]>([]);
    const [newPageDialog, setNewPageDialog] = useState<{ key: number; open: boolean; parentId: string | null }>({
        key: 0,
        open: false,
        parentId: null,
    });
    const [openBulkMenu, setOpenBulkMenu] = useState<"status" | "menu" | "copy">();
    const [isCopyToScopeOpen, setIsCopyToScopeOpen] = useState(false);
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const apple = useKeyboardShortcutPlatform() === "apple";

    const allPages = flattenPages(pages);
    const selected = allPages.find((page) => page.id === selectedId) ?? allPages[0];
    const settingsPage = allPages.find((page) => page.id === settingsDialog.id);
    const checkedPages = allPages.filter((page) => checkedIds.includes(page.id));
    const showsSelectionDetail = checkedPages.length > 1 && pageDetailCheckedIds !== checkedIds;
    const expandableIds = getExpandableTreeNodeIds(pages);
    const matchesSearch = (page: TreeNode) => page.label.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = (page: TreeNode, value: ContentStatus | "all") => value === "all" || statusOf(page) === value;
    const countFor = (value: ContentStatus | "all") => allPages.filter((page) => matchesSearch(page) && matchesStatus(page, value)).length;
    const filtered = search.trim() !== "" || statusFilter !== "all";
    // Looks the page up, since the tree's nodes leave out the status, which the rows show themselves
    const matchesFilter = filtered
        ? (node: TreeNode) => {
              const page = allPages.find((candidate) => candidate.id === node.id);
              return page != null && matchesSearch(page) && matchesStatus(page, statusFilter);
          }
        : undefined;
    const visibleIds = collectVisibleIds(pages, expandedIds, matchesFilter);
    const checkedVisibleCount = visibleIds.filter((id) => checkedIds.includes(id)).length;

    /**
     * Changes the tree, with Undo in the toast that reports it. Pages whose path changed get a redirect from their old path, undone
     * together with the change.
     */
    function change(
        nextPages: SitePage[],
        message: string,
        afterRun?: () => void,
        redirectsFor?: { pathChanges: PathChange[]; linkTargetChanges?: PathChange[]; reason: string },
    ) {
        const previousPages = pages;
        const previousRedirects = redirects;
        undoToast.perform({
            run: () => {
                setPages(nextPages);
                // Also without path changes: a copy can get a path an automatic redirect leads away from, which then goes away
                setRedirects(
                    redirectsAfterPathChanges(redirects, redirectsFor?.pathChanges ?? [], `Created automatically when ${redirectsFor?.reason}`, {
                        pages: nextPages,
                        linkTargetChanges: redirectsFor?.linkTargetChanges,
                    }),
                );
                afterRun?.();
            },
            undo: () => {
                setPages(previousPages);
                setRedirects(previousRedirects);
            },
            message: redirectsFor != null ? withRedirectCount(message, redirectingPathChanges(redirectsFor.pathChanges, nextPages)) : message,
        });
    }

    function changeStatus(page: SitePage, status: ContentStatus) {
        const verb = page.status === "archived" && status === "unpublished" ? "restored" : status;
        change(setStatus(pages, [page.id], status), `“${page.label}” ${verb}`);
    }

    const includesRoot = pages.length > 0 && checkedIds.includes(pages[0].id);
    const rootStaysReason = includesRoot ? `“${pages[0].label}” stays at the top` : undefined;
    const rootIsUniqueReason = includesRoot ? `There can only be one “${pages[0].label}”` : undefined;

    /**
     * An item of the bulk bar's status menu. Publishing and unpublishing leave archived pages alone; they have to be restored first.
     */
    function bulkStatusItem(status: ContentStatus, label: string, icon: IconName) {
        const eligible = checkedPages.filter((page) => statusOf(page) !== status && (status === "archived" || statusOf(page) !== "archived"));
        const skipped = status === "archived" ? 0 : checkedPages.filter((page) => statusOf(page) === "archived").length;
        const verb = status === "published" ? "live" : status;
        const homePageReason = status === "archived" ? rootStaysReason : undefined;
        return (
            <MenuItem
                key={status}
                label={label}
                icon={<Icon name={icon} />}
                disabled={eligible.length === 0 || homePageReason != null}
                disabledReason={
                    homePageReason ??
                    (eligible.length === 0 ? `The selected pages are already ${status}${skipped > 0 ? " or archived" : ""}` : undefined)
                }
                onClick={() =>
                    change(
                        setStatus(
                            pages,
                            eligible.map((page) => page.id),
                            status,
                        ),
                        `${nameOrCount(eligible)} ${verb}${skipped > 0 ? `, ${skipped} archived skipped` : ""}`,
                        () => setCheckedIds([]),
                    )
                }
            />
        );
    }

    function copyToClipboard(ids: string[]) {
        if (pages.length > 0 && ids.includes(pages[0].id)) {
            addToast({ message: `There can only be one “${pages[0].label}”, so it can’t be copied`, color: "info" });
            return;
        }
        setCopiedIds(ids);
        const copied = allPages.filter((page) => ids.includes(page.id));
        addToast({ message: `${nameOrCount(copied)} copied – paste from a page's menu`, color: "info" });
    }

    function paste(target: SitePage) {
        const { pages: nextPages, copyIds } = pastePages(pages, copiedIds, target.id, redirects);
        change(nextPages, `${describePages(copyIds.length)} pasted under “${target.label}”, unpublished`, () =>
            setExpandedIds((ids) => (ids.includes(target.id) ? ids : [...ids, target.id])),
        );
    }

    function deletePages(ids: string[]) {
        const deleted = allPages.filter((page) => ids.includes(page.id));
        const subpages = withDescendantIds(pages, ids).length - ids.length;
        const subject = subpages > 0 ? `${nameOrCount(deleted)} and ${describePages(subpages, "subpage")}` : nameOrCount(deleted);
        change(removePages(pages, ids), `${subject} deleted`, () => setCheckedIds((current) => current.filter((id) => !ids.includes(id))));
    }

    function openNewPageDialog(parentId: string | null) {
        setNewPageDialog((dialog) => ({ key: dialog.key + 1, open: true, parentId }));
    }

    function openMoveDialog(ids: string[]) {
        setMoveDialog((dialog) => ({ key: dialog.key + 1, open: true, ids }));
    }

    /** A page dragged out of the multi-selection takes the other selected pages along. */
    const movingIdsFor = (id: string) => (checkedIds.includes(id) ? checkedIds : [id]);

    function canDrop({ id, targetId, position }: TreeViewMove) {
        const ids = movingIdsFor(id);
        const root = pages[0];
        // The root stays in place, and pages go only into it, not next to it
        if (ids.includes(root.id) || (targetId === root.id && position !== "inside")) {
            return false;
        }
        return !withDescendantIds(pages, ids).includes(targetId);
    }

    /** Moves the pages, builds their paths anew, and creates a redirect from every old path, all undone together. */
    function moveTo(ids: string[], targetId: string, position: TreeViewMove["position"], afterRun?: () => void) {
        const movedPages = allPages.filter((page) => ids.includes(page.id));
        const { pages: nextPages, parent, pathChanges, takenPaths } = movePages(pages, ids, targetId, position);
        // An address must lead to one page, as when creating a page
        if (takenPaths.length > 0) {
            addToast({ message: `Not moved: ${takenPaths.map((path) => `“${path}”`).join(", ")} already exists`, color: "error" });
            return;
        }
        const redirectedPaths = findRedirectedPaths(
            redirects,
            pathChanges.map((pathChange) => pathChange.to),
        );
        if (redirectedPaths.length > 0) {
            addToast({
                message: `Not moved: a redirect leads away from ${redirectedPaths.map((path) => `“${path}”`).join(", ")}`,
                color: "error",
            });
            return;
        }
        change(
            nextPages,
            `${nameOrCount(movedPages)} moved under “${parent?.label ?? "the top level"}”`,
            () => {
                if (parent != null) {
                    setExpandedIds((expanded) => (expanded.includes(parent.id) ? expanded : [...expanded, parent.id]));
                }
                afterRun?.();
            },
            { pathChanges, reason: "moving" },
        );
    }

    function saveSettings(page: SitePage, settings: PageSettings) {
        const { pages: nextPages, pathChanges, linkTargetChanges } = changePageSettings(pages, page.id, settings);
        change(nextPages, `Settings of “${settings.name}” saved`, undefined, {
            pathChanges,
            linkTargetChanges,
            reason: "changing the page settings",
        });
    }

    const pageActions: PageActions = {
        onAddSubpage: (page) => openNewPageDialog(page.id),
        onPreview: (page) => addToast({ message: `The preview of “${page.label}” opens in a new tab`, color: "info" }),
        onDuplicate: (page) => {
            const { pages: nextPages, copyIds } = duplicatePages(pages, [page.id], redirects);
            change(nextPages, `“${page.label}” duplicated, unpublished`, () => setSelectedId(copyIds[0]));
        },
        onCopy: (page) => copyToClipboard([page.id]),
        onPaste: paste,
        onMove: (page) => openMoveDialog([page.id]),
        onSettings: (page) => setSettingsDialog((dialog) => ({ key: dialog.key + 1, open: true, id: page.id })),
        onStatusChange: changeStatus,
        onMenuVisibilityChange: (page, hiddenInMenu) =>
            change(
                updatePages(pages, [page.id], (current) => ({ ...current, hiddenInMenu })),
                `“${page.label}” ${hiddenInMenu ? "hidden in" : "shown in"} the menu`,
            ),
        onDelete: (page) => deletePages([page.id]),
        copiedCount: copiedIds.filter((id) => findInTree(pages, id) != null).length,
        homePageId: pages[0]?.id,
    };

    const hiddenCount = checkedPages.filter((page) => page.hiddenInMenu === true).length;

    function setHiddenInMenu(hiddenInMenu: boolean) {
        const changed = checkedPages.filter((page) => (page.hiddenInMenu === true) !== hiddenInMenu);
        change(
            updatePages(
                pages,
                changed.map((page) => page.id),
                (page) => ({ ...page, hiddenInMenu }),
            ),
            `${nameOrCount(changed)} ${hiddenInMenu ? "hidden in" : "shown in"} the menu`,
            () => setCheckedIds([]),
        );
    }

    const scopeBulkActions: BulkActionBarAction[] = (scope?.pageActions ?? []).map((action) => ({
        label: action.label,
        icon: <Icon name={action.icon} />,
        disabled: action.disabled,
        disabledReason: action.disabledReason,
        onClick: () => action.onClick(checkedPages),
    }));
    // Related actions share a menu, so the bar stays one short row
    const editBulkActions: BulkActionBarAction[] = [
        {
            label: "Status",
            icon: <Icon name="check-circle" />,
            open: openBulkMenu === "status",
            onOpenChange: (open) => setOpenBulkMenu(open ? "status" : undefined),
            menu: [
                bulkStatusItem("published", "Publish", "check"),
                bulkStatusItem("unpublished", "Unpublish", "eye-off"),
                bulkStatusItem("archived", "Archive", "archive"),
            ],
        },
        {
            label: "Menu",
            icon: <Icon name="list" />,
            open: openBulkMenu === "menu",
            onOpenChange: (open) => setOpenBulkMenu(open ? "menu" : undefined),
            menu: (
                <>
                    <MenuItem
                        label="Show in menu"
                        icon={<Icon name="invisible-item-show" />}
                        disabled={hiddenCount === 0}
                        disabledReason={hiddenCount === 0 ? "The selected pages are already shown in the menu" : undefined}
                        onClick={() => setHiddenInMenu(false)}
                    />
                    <MenuItem
                        label="Hide in menu"
                        icon={<Icon name="invisible-item-hide" />}
                        disabled={hiddenCount === checkedPages.length}
                        disabledReason={hiddenCount === checkedPages.length ? "The selected pages are already hidden in the menu" : undefined}
                        onClick={() => setHiddenInMenu(true)}
                    />
                </>
            ),
        },
        {
            label: "Copy",
            icon: <Icon name="copy" />,
            open: openBulkMenu === "copy",
            onOpenChange: (open) => setOpenBulkMenu(open ? "copy" : undefined),
            menu: (
                <>
                    <MenuItem
                        label="Copy"
                        icon={<Icon name="copy" />}
                        keyboardShortcut="mod+c"
                        disabled={includesRoot}
                        disabledReason={rootIsUniqueReason}
                        onClick={() => {
                            copyToClipboard(checkedIds);
                            setCheckedIds([]);
                        }}
                    />
                    <MenuItem
                        label="Duplicate"
                        icon={<Icon name="duplicate" />}
                        disabled={includesRoot}
                        disabledReason={rootIsUniqueReason}
                        onClick={() => {
                            const { pages: nextPages, copyIds } = duplicatePages(pages, checkedIds, redirects);
                            change(nextPages, `${describePages(copyIds.length)} duplicated, unpublished`, () => setCheckedIds(copyIds));
                        }}
                    />
                    {scope?.pageActions == null && (
                        <MenuSubmenu label="Copy to scope" icon={<Icon name="globe" />} open={isCopyToScopeOpen} onOpenChange={setIsCopyToScopeOpen}>
                            {otherScopes.map((otherScope) => (
                                <MenuItem
                                    key={otherScope}
                                    label={otherScope}
                                    onClick={() => {
                                        addToast({ message: `${nameOrCount(checkedPages)} copied to ${otherScope}, unpublished` });
                                        setCheckedIds([]);
                                    }}
                                />
                            ))}
                        </MenuSubmenu>
                    )}
                </>
            ),
        },
        {
            label: "Move…",
            icon: <Icon name="page-move" />,
            disabled: includesRoot,
            disabledReason: rootStaysReason,
            onClick: () => openMoveDialog(checkedIds),
        },
        {
            label: "Delete",
            icon: <Icon name="trash" />,
            color: "error",
            disabled: includesRoot,
            disabledReason: rootStaysReason,
            onClick: () => deletePages(checkedIds),
        },
    ];
    const bulkActions = readOnly ? scopeBulkActions : [...scopeBulkActions, ...editBulkActions];

    const emptyTitle =
        search.trim() !== "" && statusFilter !== "all"
            ? `No ${statusFilter} page is called “${search.trim()}”`
            : search.trim() !== ""
              ? `No page is called “${search.trim()}”`
              : `No page is ${statusFilter}`;

    return (
        <PageTypeShell currentId="page-tree">
            <TreeDetailLayout
                header={
                    <PageHeader
                        eyebrow={`${scope?.label ?? "Austria · German"} · ${allPages.length} ${onlyPublished ? "published pages" : "pages"}`}
                        title={scope?.pageTreeTitle ?? "Page tree"}
                        subtitle={
                            scope?.pageTreeSubtitle ??
                            `${allPages.filter((page) => statusOf(page) === "unpublished").length} unpublished · ${allPages.filter((page) => statusOf(page) === "archived").length} archived`
                        }
                        primaryAction={
                            readOnly
                                ? undefined
                                : { label: "New page", icon: <Icon name="plus" />, onClick: () => openNewPageDialog(selected?.id ?? null) }
                        }
                    />
                }
                toolbar={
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
                                expandAllDisabled={expandedIds.length === expandableIds.length}
                                collapseAllDisabled={expandedIds.length === 0}
                            />
                        }
                    >
                        {!onlyPublished &&
                            statusFilters.map((filter) => (
                                <FilterChip
                                    key={filter.value}
                                    selected={statusFilter === filter.value}
                                    onClick={() => setStatusFilter(filter.value)}
                                    count={countFor(filter.value)}
                                    startAdornment={filter.value === "all" ? undefined : <StatusIndicator status={filter.value} decorative />}
                                >
                                    {filter.label}
                                </FilterChip>
                            ))}
                    </FilterBar>
                }
                detail={
                    showsSelectionDetail ? (
                        <SelectionDetail
                            selected={checkedPages}
                            pages={pages}
                            onRemove={(id) => setCheckedIds((ids) => ids.filter((checkedId) => checkedId !== id))}
                            onClear={() => setCheckedIds([])}
                        />
                    ) : (
                        selected != null && <PageDetail page={selected} pages={pages} actions={pageActions} />
                    )
                }
                detailLabel={showsSelectionDetail ? `${checkedPages.length} pages selected` : (selected?.label ?? "Page")}
                detailOpen={detailOpen}
                onDetailOpenChange={setDetailOpen}
            >
                {scope?.pageTreeNotice != null && <div className={styles.pageTreeNotice}>{scope.pageTreeNotice}</div>}
                <ScenarioContent scenario={scenario}>
                    {pages.length === 0 ? (
                        <EmptyState
                            icon={<Icon name="page-search" />}
                            title="No pages yet"
                            description="Pages you create appear here as a tree."
                            actions={
                                <Button startIcon={<Icon name="plus" />} onClick={() => openNewPageDialog(null)}>
                                    New page
                                </Button>
                            }
                        />
                    ) : filtered && visibleIds.length === 0 ? (
                        <EmptyState
                            icon={<Icon name="page-search" />}
                            title={emptyTitle}
                            actions={
                                <Button
                                    variant="outlined"
                                    color="secondary"
                                    onClick={() => {
                                        setSearch("");
                                        setStatusFilter("all");
                                    }}
                                >
                                    Clear filter
                                </Button>
                            }
                        />
                    ) : (
                        <TreeView
                            aria-label="Pages"
                            className={styles.pageTree}
                            nodes={withCounts(pages)}
                            expandedIds={expandedIds}
                            onExpandedChange={setExpandedIds}
                            selectedId={selected?.id}
                            onSelect={showDetail}
                            onOpen={(id) => {
                                window.location.hash = `page-tree/${id}`;
                            }}
                            checkable
                            checkedIds={checkedIds}
                            onCheckedChange={setCheckedIds}
                            draggable={!readOnly}
                            canDrop={canDrop}
                            onMove={(move) => moveTo(movingIdsFor(move.id), move.targetId, move.position)}
                            filter={matchesFilter}
                            onKeyDown={(event) => {
                                const id = event.target instanceof HTMLElement ? event.target.dataset.id : undefined;
                                const page = id != null ? findInTree(pages, id) : undefined;
                                if (page == null) {
                                    return;
                                }
                                if (matchesKeyboardShortcut(event, "mod+c", apple)) {
                                    event.preventDefault();
                                    copyToClipboard(checkedIds.includes(page.id) ? checkedIds : [page.id]);
                                } else if (matchesKeyboardShortcut(event, "mod+v", apple) && pageActions.copiedCount > 0) {
                                    event.preventDefault();
                                    paste(page);
                                }
                            }}
                            renderActions={(node) => {
                                const page = allPages.find((candidate) => candidate.id === node.id);
                                if (page == null) {
                                    return null;
                                }
                                return (
                                    <>
                                        {onlyPublished ? null : readOnly ? (
                                            <StatusIndicator status={statusOf(page)} dotOnly />
                                        ) : (
                                            <PageStatusMenu
                                                page={page}
                                                isHomePage={page.id === pageActions.homePageId}
                                                onChange={(status) => changeStatus(page, status)}
                                            />
                                        )}
                                        <span className={styles.rowButtons}>
                                            {scope?.pageActions?.map((action) => (
                                                <IconButton
                                                    key={action.label}
                                                    aria-label={`${action.label.replace(/…$/, "")} “${page.label}”…`}
                                                    variant="text"
                                                    color="secondary"
                                                    size="small"
                                                    disabled={action.disabled}
                                                    onClick={() => action.onClick([page])}
                                                >
                                                    <Icon name={action.icon} />
                                                </IconButton>
                                            ))}
                                            {!readOnly && (
                                                <IconButton
                                                    aria-label="Add subpage"
                                                    variant="text"
                                                    color="secondary"
                                                    size="small"
                                                    className={styles.addSubpage}
                                                    onClick={() => pageActions.onAddSubpage(page)}
                                                >
                                                    <Icon name="plus" />
                                                </IconButton>
                                            )}
                                            <PageActionsMenu
                                                page={page}
                                                actions={pageActions}
                                                onShowDetail={(page) => showPageDetail(page.id)}
                                                trigger={
                                                    <IconButton aria-label="Actions" variant="text" color="secondary" size="small">
                                                        <Icon name="more-horizontal" />
                                                    </IconButton>
                                                }
                                            />
                                        </span>
                                    </>
                                );
                            }}
                        />
                    )}
                </ScenarioContent>
            </TreeDetailLayout>
            <BulkActionBar count={checkedIds.length} onClear={() => setCheckedIds([])} actions={bulkActions} />
            <NewPageDialog
                key={newPageDialog.key}
                open={newPageDialog.open}
                onOpenChange={(open) => setNewPageDialog((dialog) => ({ ...dialog, open }))}
                pages={pages}
                defaultParentId={newPageDialog.parentId}
                onCreate={(newPage) => {
                    newPageCounter += 1;
                    const id = `new-page-${newPageCounter}`;
                    const nextPages = addChild(pages, newPage.parentId, {
                        id,
                        label: newPage.name,
                        type: newPage.documentType === "link" ? "link" : "page",
                        status: "unpublished",
                        path: newPage.path,
                        hiddenInMenu: newPage.hiddenInMenu,
                        template: templateFor(newPage.documentType),
                        editor: "Max Mustermann",
                        edited: "Just now",
                    });
                    setPages(nextPages);
                    setRedirects(redirectsAfterPathChanges(redirects, [], "", { pages: nextPages }));
                    if (newPage.parentId != null) {
                        setExpandedIds((ids) => (ids.includes(newPage.parentId ?? "") ? ids : [...ids, newPage.parentId ?? ""]));
                    }
                    setSelectedId(id);
                    addToast({ message: `“${newPage.name}” created, unpublished` });
                }}
            />
            <MovePageDialog
                key={moveDialog.key}
                open={moveDialog.open}
                onOpenChange={(open) => setMoveDialog((dialog) => ({ ...dialog, open }))}
                pages={pages}
                movingIds={moveDialog.ids}
                onMove={(targetId) =>
                    moveTo(moveDialog.ids, targetId, "inside", () => setCheckedIds((current) => current.filter((id) => !moveDialog.ids.includes(id))))
                }
            />
            {settingsPage != null && (
                <PageSettingsDialog
                    key={settingsDialog.key}
                    open={settingsDialog.open}
                    onOpenChange={(open) => setSettingsDialog((dialog) => ({ ...dialog, open }))}
                    pages={pages}
                    page={settingsPage}
                    onSave={(settings) => saveSettings(settingsPage, settings)}
                />
            )}
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}
