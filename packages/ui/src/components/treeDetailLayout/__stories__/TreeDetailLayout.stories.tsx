import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { storyModKey } from "../../../storybook/keyboardPlatformDecorator";
import { PageTypeShell, StructureFrame, StructureRegion } from "../../../storybook/pageTypes/PageTypeShell";
import { MovePagesDialog } from "../../../storybook/patterns/MovePagesDialog";
import {
    copyNodes,
    countDescendants,
    findNode,
    findTrail,
    flattenNodes,
    moveNodes,
    removeNodes,
    updateNodes,
    withDescendantIds,
} from "../../../storybook/patterns/pageTree";
import { PatternLegend, PatternPage, PatternRules, PatternSection, PatternUses } from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Avatar } from "../../avatar/Avatar";
import { BulkActionBar, type BulkActionBarAction } from "../../bulkActionBar/BulkActionBar";
import { Button } from "../../button/Button";
import { Checkbox } from "../../checkbox/Checkbox";
import { CopyField } from "../../copyField/CopyField";
import { EmptyState } from "../../emptyState/EmptyState";
import { FilterBar } from "../../filterBar/FilterBar";
import { FilterChip } from "../../filterChip/FilterChip";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { useKeyboardShortcutPlatform } from "../../keyboardShortcut/keyboardShortcutPlatform";
import { matchesKeyboardShortcut } from "../../keyboardShortcut/useKeyboardShortcut";
import { KeyValueList } from "../../keyValueList/KeyValueList";
import { LinkedContent } from "../../linkedContent/LinkedContent";
import { Menu } from "../../menu/Menu";
import { MenuGroup } from "../../menu/MenuGroup";
import { MenuItem } from "../../menu/MenuItem";
import { MenuSeparator } from "../../menu/MenuSeparator";
import { PageHeader } from "../../pageHeader/PageHeader";
import { Panel } from "../../panel/Panel";
import { StatusIndicator } from "../../statusIndicator/StatusIndicator";
import { StatusMenu, type StatusMenuOption } from "../../statusMenu/StatusMenu";
import { Switch } from "../../switch/Switch";
import { ToastViewport } from "../../toast/ToastViewport";
import { useToasts } from "../../toast/useToasts";
import { getExpandableTreeNodeIds, getVisibleTreeNodeIds, type TreeNode, TreeView, type TreeViewMove } from "../../treeView/TreeView";
import { TreeViewExpandButtons } from "../../treeViewExpandButtons/TreeViewExpandButtons";
import { Typography } from "../../typography/Typography";
import { useUndoToast } from "../../undoToast/useUndoToast";
import { TreeDetailLayout, type TreeDetailLayoutProps } from "../TreeDetailLayout";
import styles from "./TreeDetailLayout.stories.module.scss";

type PageStatus = "published" | "unpublished" | "archived";

const pageTree: TreeNode[] = [
    {
        id: "home",
        label: "Home",
        icon: <Icon name="home" />,
        status: "published",
        path: "/",
        children: [
            {
                id: "careers",
                label: "Careers",
                status: "published",
                path: "/careers",
                children: [
                    { id: "jobs", label: "Open positions", status: "published", path: "/careers/open-positions" },
                    { id: "benefits", label: "Benefits", status: "unpublished", path: "/careers/benefits" },
                    { id: "apply", label: "How to apply", status: "published", path: "/careers/how-to-apply" },
                    { id: "trainees", label: "Trainee program 2025", status: "archived", path: "/careers/trainees-2025" },
                ],
            },
            {
                id: "about",
                label: "About us",
                status: "published",
                path: "/about-us",
                children: [
                    { id: "team", label: "Team", status: "published", path: "/about-us/team" },
                    { id: "locations", label: "Locations", status: "published", path: "/about-us/locations" },
                ],
            },
            { id: "news", label: "News", status: "published", path: "/news" },
            { id: "shop", label: "Shop", type: "link", status: "published", path: "https://shop.example.com" },
            { id: "imprint", label: "Imprint", status: "published", path: "/imprint", hiddenInMenu: true },
            { id: "privacy", label: "Privacy", status: "published", path: "/privacy", hiddenInMenu: true },
        ],
    },
];

const statusLabels: Record<PageStatus, string> = { published: "Published", unpublished: "Unpublished", archived: "Archived" };
const pageStatuses: PageStatus[] = ["published", "unpublished", "archived"];

const statusFilters: { value: PageStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
    ...pageStatuses.map((status) => ({ value: status, label: statusLabels[status] })),
];

function statusOf(page: TreeNode): PageStatus {
    return page.status === "archived" || page.status === "unpublished" ? page.status : "published";
}

function describePages(count: number, noun = "page") {
    return count === 1 ? `1 ${noun}` : `${count} ${noun}s`;
}

function nameOrCount(pages: TreeNode[]) {
    return pages.length === 1 ? `“${pages[0].label}”` : describePages(pages.length);
}

function withCounts(pages: TreeNode[]): TreeNode[] {
    return pages.map((page) => ({
        ...page,
        count: page.children != null && page.children.length > 0 ? countDescendants(page) : undefined,
        children: page.children && withCounts(page.children),
    }));
}

let newPageCounter = 0;

/** The actions on one page, in its row's menu and in the detail's menu. */
interface PageActions {
    onEdit: (page: TreeNode) => void;
    onPreview: (page: TreeNode) => void;
    onSettings: (page: TreeNode) => void;
    onAddSubpage: (page: TreeNode) => void;
    onDuplicate: (page: TreeNode) => void;
    onCopy: (page: TreeNode) => void;
    onPaste: (page: TreeNode) => void;
    onMove: (page: TreeNode) => void;
    onStatusChange: (page: TreeNode, status: PageStatus) => void;
    onMenuVisibilityChange: (page: TreeNode, hiddenInMenu: boolean) => void;
    onDelete: (page: TreeNode) => void;
    copiedCount: number;
    /** The home page stays at the top of the site: it can't be moved, copied, archived, or deleted. */
    homePageId: string | undefined;
}

function PageActionsMenu({
    page,
    actions,
    trigger,
    onShowDetail,
}: {
    page: TreeNode;
    actions: PageActions;
    trigger: ReactElement;
    onShowDetail?: (page: TreeNode) => void;
}) {
    const [open, setOpen] = useState(false);
    const status = statusOf(page);
    const isHomePage = page.id === actions.homePageId;
    return (
        <Menu open={open} onOpenChange={setOpen} placement="bottom-end" trigger={trigger}>
            <MenuGroup label={page.label}>
                <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => actions.onEdit(page)} />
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

/** The status at the end of a row, with a menu to change it right there. */
function PageStatusMenu({ page, isHomePage, onChange }: { page: TreeNode; isHomePage: boolean; onChange: (status: PageStatus) => void }) {
    const [open, setOpen] = useState(false);
    const status = statusOf(page);
    const options: StatusMenuOption[] = pageStatuses.map((value) => ({ value, disabled: isHomePage && value === "archived" }));
    return (
        <StatusMenu
            value={status}
            onChange={(value) => {
                if (value === "published" || value === "unpublished" || value === "archived") {
                    onChange(value);
                }
            }}
            options={options}
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            aria-label={`Status of “${page.label}”: ${statusLabels[status]}`}
        />
    );
}

function PageDetail({ page, nodes, actions }: { page: TreeNode; nodes: TreeNode[]; actions: PageActions }) {
    const trail = findTrail(nodes, page.id) ?? [];
    const status = statusOf(page);
    const isLink = page.type === "link";
    return (
        <Panel
            title="Selected"
            actions={
                <PageActionsMenu
                    page={page}
                    actions={actions}
                    trigger={
                        <IconButton aria-label={`Actions for “${page.label}”`} variant="text" color="secondary" size="small">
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
                    <Button startIcon={<Icon name="edit" />} onClick={() => actions.onEdit(page)}>
                        Edit
                    </Button>
                    <Button variant="outlined" color="secondary" startIcon={<Icon name="eye" />} onClick={() => actions.onPreview(page)}>
                        Preview
                    </Button>
                    <Button variant="outlined" color="secondary" startIcon={<Icon name="gear" />} onClick={() => actions.onSettings(page)}>
                        Settings
                    </Button>
                </div>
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
                        { key: "Status", value: <StatusIndicator status={status} /> },
                        { key: "Template", value: isLink ? "External link" : "Content page" },
                        {
                            key: "Changed",
                            value: (
                                <span className={styles.changedBy}>
                                    <Avatar name="Anna Klein" size="small" />
                                    12 min ago by Anna Klein
                                </span>
                            ),
                        },
                        { key: "Subpages", value: countDescendants(page) },
                    ]}
                />
                {page.id === "jobs" && (
                    <LinkedContent href="#job-ads" icon={<Icon name="page" />} title="Job ads" description="This page lists 47 job ads" />
                )}
            </div>
        </Panel>
    );
}

/** Takes the detail's place while several pages are checked: what the bar's actions act on. */
function SelectionDetail({
    selected,
    nodes,
    onRemove,
    onClear,
}: {
    selected: TreeNode[];
    nodes: TreeNode[];
    onRemove: (id: string) => void;
    onClear: () => void;
}) {
    const subpages =
        withDescendantIds(
            nodes,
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
                        ...pageStatuses.map((status) => ({
                            key: statusLabels[status],
                            value: (
                                <StatusIndicator status={status}>
                                    {String(selected.filter((page) => statusOf(page) === status).length)}
                                </StatusIndicator>
                            ),
                        })),
                        { key: "Hidden in menu", value: selected.filter((page) => page.hiddenInMenu === true).length },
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
                    The bar below acts on all of them.{subpages > 0 ? ` Delete also removes the ${describePages(subpages, "subpage")} below.` : ""}
                </Typography>
            </div>
        </Panel>
    );
}

interface PageTreePageProps extends Pick<TreeDetailLayoutProps, "surface"> {
    initialPages?: TreeNode[];
}

function PageTreePage({ surface, initialPages = pageTree }: PageTreePageProps) {
    const [pages, setPages] = useState(initialPages);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<PageStatus | "all">("all");
    const [expandedIds, setExpandedIds] = useState(["home", "careers"]);
    const [selectedId, setSelectedId] = useState("jobs");
    const [detailOpen, setDetailOpen] = useState(false);
    const [checkedIds, setCheckedIds] = useState<string[]>([]);
    // The checks belong to the pages that were in view: a new search or filter starts over, so a bulk action can't reach pages the editor no longer sees.
    const changeSearch = (value: string) => {
        setSearch(value);
        setCheckedIds([]);
    };
    const changeStatusFilter = (value: PageStatus | "all") => {
        setStatusFilter(value);
        setCheckedIds([]);
    };
    // The checks at the time a row's Details action asked for one page; any change of the checks shows their summary again
    const [pageDetailCheckedIds, setPageDetailCheckedIds] = useState<string[]>();
    const [copiedIds, setCopiedIds] = useState<string[]>([]);
    const [moveDialog, setMoveDialog] = useState<{ key: number; open: boolean; ids: string[] }>({ key: 0, open: false, ids: [] });
    const [openBulkMenu, setOpenBulkMenu] = useState<"status" | "menu" | "copy">();
    const { toasts, add: addToast, dismiss } = useToasts();
    const undoToast = useUndoToast({ addToast });
    const apple = useKeyboardShortcutPlatform() === "apple";

    const allPages = flattenNodes(pages);
    const selected = allPages.find((page) => page.id === selectedId) ?? allPages[0];
    const checkedPages = allPages.filter((page) => checkedIds.includes(page.id));
    const showsSelectionDetail = checkedPages.length > 1 && pageDetailCheckedIds !== checkedIds;
    const expandableIds = getExpandableTreeNodeIds(pages);
    const query = search.trim().toLowerCase();
    const matchesSearch = (page: TreeNode) => page.label.toLowerCase().includes(query);
    const matchesStatus = (page: TreeNode, value: PageStatus | "all") => value === "all" || statusOf(page) === value;
    const countFor = (value: PageStatus | "all") => allPages.filter((page) => matchesSearch(page) && matchesStatus(page, value)).length;
    const filter = query !== "" || statusFilter !== "all" ? (page: TreeNode) => matchesSearch(page) && matchesStatus(page, statusFilter) : undefined;
    const visibleIds = getVisibleTreeNodeIds(pages, expandedIds, filter);
    const checkedVisibleCount = visibleIds.filter((id) => checkedIds.includes(id)).length;
    const homePage = pages.at(0);
    const includesHomePage = homePage != null && checkedIds.includes(homePage.id);
    const homePageStaysReason = includesHomePage ? `“${homePage.label}” stays at the top` : undefined;

    const showDetail = (id: string) => {
        setSelectedId(id);
        setDetailOpen(true);
        setPageDetailCheckedIds(undefined);
    };

    /** Changes the pages at once; the toast names the result and offers Undo. */
    function change(nextPages: TreeNode[], message: string, afterRun?: () => void) {
        const previousPages = pages;
        undoToast.perform({
            run: () => {
                setPages(nextPages);
                afterRun?.();
            },
            undo: () => setPages(previousPages),
            message,
        });
    }

    const expand = (id: string) => setExpandedIds((ids) => (ids.includes(id) ? ids : [...ids, id]));

    function copy(ids: string[]) {
        if (homePage != null && ids.includes(homePage.id)) {
            addToast({ message: `There can only be one “${homePage.label}”, so it can’t be copied`, color: "info" });
            return;
        }
        setCopiedIds(ids);
        addToast({ message: `${nameOrCount(allPages.filter((page) => ids.includes(page.id)))} copied – paste from a page’s menu`, color: "info" });
    }

    function paste(target: TreeNode) {
        const { nodes, copyIds } = copyNodes(pages, copiedIds, target.id, "inside");
        change(nodes, `${describePages(copyIds.length)} pasted under “${target.label}”, unpublished`, () => expand(target.id));
    }

    function deletePages(ids: string[]) {
        const deleted = allPages.filter((page) => ids.includes(page.id));
        const subpages = withDescendantIds(pages, ids).length - ids.length;
        const subject = subpages > 0 ? `${nameOrCount(deleted)} and ${describePages(subpages, "subpage")}` : nameOrCount(deleted);
        change(removeNodes(pages, ids), `${subject} deleted`, () => setCheckedIds((current) => current.filter((id) => !ids.includes(id))));
    }

    function moveTo(ids: string[], targetId: string, position: TreeViewMove["position"]) {
        const moved = allPages.filter((page) => ids.includes(page.id));
        const nextPages = moveNodes(pages, ids, targetId, position);
        const parent = findTrail(nextPages, ids[0])?.at(-1);
        change(nextPages, `${nameOrCount(moved)} moved under “${parent?.label ?? "the top level"}”`, () => {
            if (parent != null) {
                expand(parent.id);
            }
            setCheckedIds((current) => current.filter((id) => !ids.includes(id)));
        });
    }

    function setStatus(ids: string[], status: PageStatus, message: string) {
        change(
            updateNodes(pages, ids, (page) => ({ ...page, status })),
            message,
            () => setCheckedIds([]),
        );
    }

    function setHiddenInMenu(ids: string[], hiddenInMenu: boolean, message: string) {
        change(
            updateNodes(pages, ids, (page) => ({ ...page, hiddenInMenu })),
            message,
        );
    }

    const pageActions: PageActions = {
        onEdit: (page) => addToast({ message: `“${page.label}” opens in the editor`, color: "info" }),
        onPreview: (page) => addToast({ message: `The preview of “${page.label}” opens in a new tab`, color: "info" }),
        onSettings: (page) => addToast({ message: `The settings of “${page.label}” open in a dialog`, color: "info" }),
        onAddSubpage: (page) => {
            newPageCounter += 1;
            const id = `new-page-${newPageCounter}`;
            const newPage: TreeNode = {
                id,
                label: "New page",
                status: "unpublished",
                path: `${page.path === "/" ? "" : (page.path ?? "")}/new-page`,
            };
            change(
                updateNodes(pages, [page.id], (parent) => ({ ...parent, children: [...(parent.children ?? []), newPage] })),
                `“New page” created under “${page.label}”, unpublished`,
                () => {
                    expand(page.id);
                    showDetail(id);
                },
            );
        },
        onDuplicate: (page) => {
            const { nodes, copyIds } = copyNodes(pages, [page.id], page.id, "after");
            change(nodes, `“${page.label}” duplicated, unpublished`, () => setSelectedId(copyIds[0]));
        },
        onCopy: (page) => copy([page.id]),
        onPaste: paste,
        onMove: (page) => setMoveDialog((dialog) => ({ key: dialog.key + 1, open: true, ids: [page.id] })),
        onStatusChange: (page, status) => {
            const verb = statusOf(page) === "archived" && status === "unpublished" ? "restored" : status;
            change(
                updateNodes(pages, [page.id], (current) => ({ ...current, status })),
                `“${page.label}” ${verb}`,
            );
        },
        onMenuVisibilityChange: (page, hiddenInMenu) =>
            setHiddenInMenu([page.id], hiddenInMenu, `“${page.label}” ${hiddenInMenu ? "hidden in" : "shown in"} the menu`),
        onDelete: (page) => deletePages([page.id]),
        copiedCount: copiedIds.filter((id) => findNode(pages, id) != null).length,
        homePageId: homePage?.id,
    };

    /** Publishing and unpublishing skip archived pages, which have to be restored first; the toast says so. */
    function bulkStatusItem(status: PageStatus, label: string, icon: "check" | "eye-off" | "archive") {
        const eligible = checkedPages.filter((page) => statusOf(page) !== status && (status === "archived" || statusOf(page) !== "archived"));
        const skipped = status === "archived" ? 0 : checkedPages.filter((page) => statusOf(page) === "archived").length;
        const homePageReason = status === "archived" ? homePageStaysReason : undefined;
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
                    setStatus(
                        eligible.map((page) => page.id),
                        status,
                        `${nameOrCount(eligible)} ${status}${skipped > 0 ? `, ${skipped} archived skipped` : ""}`,
                    )
                }
            />
        );
    }

    const hiddenCount = checkedPages.filter((page) => page.hiddenInMenu === true).length;

    // Related actions share a menu, so the bar stays one short row
    const bulkActions: BulkActionBarAction[] = [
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
                        onClick={() => {
                            const changed = checkedPages.filter((page) => page.hiddenInMenu === true);
                            setHiddenInMenu(
                                changed.map((page) => page.id),
                                false,
                                `${nameOrCount(changed)} shown in the menu`,
                            );
                        }}
                    />
                    <MenuItem
                        label="Hide in menu"
                        icon={<Icon name="invisible-item-hide" />}
                        disabled={hiddenCount === checkedPages.length}
                        disabledReason={hiddenCount === checkedPages.length ? "The selected pages are already hidden in the menu" : undefined}
                        onClick={() => {
                            const changed = checkedPages.filter((page) => page.hiddenInMenu !== true);
                            setHiddenInMenu(
                                changed.map((page) => page.id),
                                true,
                                `${nameOrCount(changed)} hidden in the menu`,
                            );
                        }}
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
                        disabled={includesHomePage}
                        disabledReason={includesHomePage ? `There can only be one “${homePage.label}”` : undefined}
                        onClick={() => {
                            copy(checkedIds);
                            setCheckedIds([]);
                        }}
                    />
                    <MenuItem
                        label="Duplicate"
                        icon={<Icon name="duplicate" />}
                        disabled={includesHomePage}
                        disabledReason={includesHomePage ? `There can only be one “${homePage.label}”` : undefined}
                        onClick={() => {
                            const { nodes, copyIds } = copyNodes(pages, checkedIds, checkedIds[checkedIds.length - 1], "after");
                            change(nodes, `${describePages(copyIds.length)} duplicated, unpublished`, () => setCheckedIds(copyIds));
                        }}
                    />
                </>
            ),
        },
        {
            label: "Move…",
            icon: <Icon name="page-move" />,
            disabled: includesHomePage,
            disabledReason: homePageStaysReason,
            onClick: () => setMoveDialog((dialog) => ({ key: dialog.key + 1, open: true, ids: checkedIds })),
        },
        {
            label: "Delete",
            icon: <Icon name="trash" />,
            color: "error",
            disabled: includesHomePage,
            disabledReason: homePageStaysReason,
            onClick: () => deletePages(checkedIds),
        },
    ];

    /** A page dragged out of the checked pages takes the other checked pages along. */
    const movingIdsFor = (id: string) => (checkedIds.includes(id) ? checkedIds : [id]);

    function canDrop({ id, targetId, position }: TreeViewMove) {
        const ids = movingIdsFor(id);
        // The home page stays in place, and pages go only into it, not next to it
        if (homePage == null || ids.includes(homePage.id) || (targetId === homePage.id && position !== "inside")) {
            return false;
        }
        return !withDescendantIds(pages, ids).includes(targetId);
    }

    const emptyTitle =
        query !== "" && statusFilter !== "all"
            ? `No ${statusFilter} page is called “${search.trim()}”`
            : query !== ""
              ? `No page is called “${search.trim()}”`
              : `No page is ${statusFilter}`;

    let tree: ReactElement;
    if (pages.length === 0) {
        tree = (
            <EmptyState
                icon={<Icon name="page-search" />}
                title="No pages yet"
                description="Pages you create appear here as a tree."
                actions={<Button startIcon={<Icon name="plus" />}>New page</Button>}
            />
        );
    } else if (filter != null && visibleIds.length === 0) {
        tree = (
            <EmptyState
                icon={<Icon name="page-search" />}
                title={emptyTitle}
                actions={
                    <Button
                        variant="outlined"
                        color="secondary"
                        onClick={() => {
                            changeSearch("");
                            changeStatusFilter("all");
                        }}
                    >
                        Clear filter
                    </Button>
                }
            />
        );
    } else {
        tree = (
            <TreeView
                aria-label="Pages"
                nodes={withCounts(pages)}
                expandedIds={expandedIds}
                onExpandedChange={setExpandedIds}
                selectedId={selected?.id}
                onSelect={showDetail}
                onOpen={(id) => pageActions.onEdit(findNode(pages, id) ?? allPages[0])}
                checkable
                checkedIds={checkedIds}
                onCheckedChange={setCheckedIds}
                draggable
                canDrop={canDrop}
                onMove={(move) => moveTo(movingIdsFor(move.id), move.targetId, move.position)}
                filter={filter}
                onKeyDown={(event) => {
                    const id = event.target instanceof HTMLElement ? event.target.dataset.id : undefined;
                    const page = id != null ? findNode(pages, id) : undefined;
                    // A pending cut has already been pasted
                    if (page == null || event.defaultPrevented) {
                        return;
                    }
                    if (matchesKeyboardShortcut(event, "mod+c", apple)) {
                        event.preventDefault();
                        copy(checkedIds.includes(page.id) ? checkedIds : [page.id]);
                    } else if (matchesKeyboardShortcut(event, "mod+v", apple) && pageActions.copiedCount > 0) {
                        event.preventDefault();
                        paste(page);
                    }
                }}
                renderStatus={(node) => {
                    const page = findNode(pages, node.id);
                    return (
                        page != null && (
                            <PageStatusMenu
                                page={page}
                                isHomePage={page.id === homePage?.id}
                                onChange={(status) => pageActions.onStatusChange(page, status)}
                            />
                        )
                    );
                }}
                renderActions={(node) => {
                    const page = findNode(pages, node.id);
                    if (page == null) {
                        return null;
                    }
                    return (
                        <>
                            <IconButton
                                aria-label={`Add subpage to “${page.label}”`}
                                variant="text"
                                color="secondary"
                                size="small"
                                onClick={() => pageActions.onAddSubpage(page)}
                            >
                                <Icon name="plus" />
                            </IconButton>
                            <PageActionsMenu
                                page={page}
                                actions={pageActions}
                                onShowDetail={(shown) => {
                                    showDetail(shown.id);
                                    setPageDetailCheckedIds(checkedIds);
                                }}
                                trigger={
                                    <IconButton aria-label={`Actions for “${page.label}”`} variant="text" color="secondary" size="small">
                                        <Icon name="more-horizontal" />
                                    </IconButton>
                                }
                            />
                        </>
                    );
                }}
            />
        );
    }

    return (
        <>
            <TreeDetailLayout
                surface={surface}
                header={
                    <PageHeader
                        eyebrow={`Austria · German · ${describePages(allPages.length)}`}
                        title="Page tree"
                        subtitle={`${allPages.filter((page) => statusOf(page) === "unpublished").length} unpublished · ${allPages.filter((page) => statusOf(page) === "archived").length} archived`}
                        primaryAction={{ label: "New page", icon: <Icon name="plus" /> }}
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={search}
                        onSearchChange={changeSearch}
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
                        {statusFilters.map((statusFilterOption) => (
                            <FilterChip
                                key={statusFilterOption.value}
                                selected={statusFilter === statusFilterOption.value}
                                onClick={() => changeStatusFilter(statusFilterOption.value)}
                                count={countFor(statusFilterOption.value)}
                                startAdornment={
                                    statusFilterOption.value === "all" ? undefined : <StatusIndicator status={statusFilterOption.value} decorative />
                                }
                            >
                                {statusFilterOption.label}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
                detail={
                    showsSelectionDetail ? (
                        <SelectionDetail
                            selected={checkedPages}
                            nodes={pages}
                            onRemove={(id) => setCheckedIds((ids) => ids.filter((checkedId) => checkedId !== id))}
                            onClear={() => setCheckedIds([])}
                        />
                    ) : (
                        selected != null && <PageDetail page={selected} nodes={pages} actions={pageActions} />
                    )
                }
                detailLabel={showsSelectionDetail ? `${checkedPages.length} pages selected` : (selected?.label ?? "Page")}
                detailOpen={detailOpen}
                onDetailOpenChange={setDetailOpen}
            >
                {tree}
            </TreeDetailLayout>
            {checkedIds.length > 0 && <BulkActionBar count={checkedIds.length} onClear={() => setCheckedIds([])} actions={bulkActions} />}
            <MovePagesDialog
                key={moveDialog.key}
                open={moveDialog.open}
                onOpenChange={(open) => setMoveDialog((dialog) => ({ ...dialog, open }))}
                nodes={pages}
                movingIds={moveDialog.ids}
                onMove={(targetId) => moveTo(moveDialog.ids, targetId, "inside")}
            />
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </>
    );
}

const meta = {
    component: TreeDetailLayout,
    title: "Page types/Page tree",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "The page tree with the detail of the active page. The page header has the scope, the count, and “New page”; the tree's card starts with the toolbar that selects all visible pages, searches, filters by status, and expands or collapses. Each row shows its status, which changes in place, and on hover its actions. The detail on the right shows the active page, or a summary while several pages are checked, and stays in view while scrolling. Checked pages get the bulk action bar. Every change runs at once and offers Undo.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        header: null,
        children: null,
        detail: null,
    },
    argTypes: {
        header: { control: false },
        toolbar: { control: false },
        surface: { control: "radio", options: ["glass", "solid", "none"] },
        children: { control: false },
        detail: { control: false },
        detailLabel: { control: "text" },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof TreeDetailLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The page tree of the career portal inside the app frame.
 *
 * **Rules**
 *
 * - Do: show the active page in the detail on the right and edit only through its button; while several pages are checked, show a
 *   summary of them there instead, until a row's "Details" asks for one page.
 * - Do: show the status in every row and let it change in place; show the row's actions on hover, focus, and on the active row.
 * - Do: open the detail's bottom sheet when a node is selected (`detailOpen`, `onDetailOpenChange`), so narrow layouts don't show it below a
 *   long tree.
 * - Do: run every change at once and report it in a toast with Undo; disable what doesn't apply and say why.
 * - Don't: show the detail as a dialog on wide layouts; offer a tree of more than 50 pages without a filter.
 */
export const Default: Story = {
    render: (args) => (
        <PageTypeShell currentId="page-tree">
            <PageTreePage surface={args.surface} />
        </PageTypeShell>
    ),
    play: async ({ canvas }) => {
        await userEvent.click(within(canvas.getByRole("tree", { name: "Pages" })).getByText("Benefits"));
        const detail = canvas.getByRole("complementary", { name: "Benefits" });
        await expect(within(detail).getByRole("switch", { name: /Published/ })).not.toBeChecked();
        await userEvent.click(within(detail).getByRole("switch", { name: /Published/ }));
        await waitFor(() => expect(within(detail).getByRole("switch", { name: /Published/ })).toBeChecked());
        await expect(canvas.getByText("“Benefits” published")).toBeVisible();
    },
};

/**
 * The status menu in a row changes the status in place; the toast offers Undo.
 */
export const ChangeStatusInRow: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Status of “How to apply”: Published" }));
        await userEvent.click(within(await screen.findByRole("menu")).getByRole("menuitemradio", { name: "Archived" }));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Status of “How to apply”: Archived" })).toBeVisible());

        await userEvent.click(canvas.getByRole("button", { name: "Undo" }));
        await waitFor(() => expect(canvas.getByRole("button", { name: "Status of “How to apply”: Published" })).toBeVisible());
    },
};

/**
 * While more than one page is checked, the detail shows a summary of the checked pages. "Select all visible pages" checks only the
 * pages the tree shows; the bar's grouped actions say why one doesn't apply.
 */
export const SeveralPagesChecked: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("button", { name: "Collapse all" }));
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select all visible pages" }));
        await waitFor(() => expect(canvas.getByText("1 selected")).toBeVisible());
        await userEvent.click(canvas.getByRole("button", { name: "Expand all" }));
        await userEvent.click(within(canvas.getByRole("tree", { name: "Pages" })).getByText("Careers"));
        await userEvent.keyboard(" ");

        const summary = canvas.getByRole("complementary", { name: "2 pages selected" });
        await expect(within(summary).getByRole("list", { name: "Selected pages" })).toBeVisible();
        await expect(canvas.getByRole("button", { name: /Move…/ })).toHaveAttribute("aria-disabled", "true");

        await userEvent.click(within(summary).getByRole("button", { name: "Remove “Home” from the selection" }));
        await waitFor(() => expect(canvas.getByRole("complementary", { name: "Careers" })).toBeVisible());
    },
};

/**
 * A new search or status filter clears the checks, so that a bulk action only reaches pages the editor sees.
 */
export const FilterClearsChecks: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select all visible pages" }));
        await waitFor(() => expect(canvas.getByRole("button", { name: /Move…/ })).toBeVisible());
        await userEvent.type(canvas.getByRole("searchbox", { name: "Filter pages" }), "Careers");
        await waitFor(() => expect(canvas.queryByRole("button", { name: /Move…/ })).toBeNull());
    },
};

/**
 * "Move…" in the bar picks the new parent in a tree that leaves out the moving pages; the toast offers Undo.
 */
export const MoveCheckedPages: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        const tree = canvas.getByRole("tree", { name: "Pages" });
        await userEvent.click(within(tree).getByText("Benefits"));
        await userEvent.keyboard(" ");
        await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
        await waitFor(() => expect(canvas.getByText("2 selected")).toBeVisible());

        await userEvent.click(canvas.getByRole("button", { name: "Move…" }));
        const dialog = await screen.findByRole("dialog", { name: "Move 2 pages" });
        await expect(within(dialog).queryByText("Benefits")).toBeNull();
        await userEvent.click(within(within(dialog).getByRole("tree", { name: "New parent page" })).getByText("About us"));
        await userEvent.click(within(dialog).getByRole("button", { name: "Move" }));
        await waitFor(() => expect(canvas.getByText("2 pages moved under “About us”")).toBeVisible());
        const aboutUs = within(tree).getByRole("treeitem", { name: /^About us/ });
        await expect(within(aboutUs).getByRole("treeitem", { name: "Benefits" })).toBeVisible();
    },
};

/**
 * `mod+c` copies the focused page, or the checked pages; `mod+v` pastes the copies into the focused page. A page cut with `mod+x`
 * is pasted instead, as the tree handles a pending cut first.
 */
export const CopyAndPaste: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        const mod = storyModKey();
        const tree = canvas.getByRole("tree", { name: "Pages" });
        await userEvent.click(within(tree).getByText("Benefits"));
        await userEvent.keyboard(`{${mod}>}c{/${mod}}`);
        await userEvent.click(within(tree).getByText("About us"));
        await userEvent.keyboard(`{${mod}>}v{/${mod}}`);
        await waitFor(() => expect(canvas.getByText("1 page pasted under “About us”, unpublished")).toBeVisible());
        await expect(within(tree).getByRole("treeitem", { name: "Benefits (copy)" })).toBeVisible();
    },
};

/**
 * A site without pages yet offers to create the first one.
 */
export const EmptyTree: Story = {
    render: (args) => (
        <PageTypeShell currentId="page-tree">
            <PageTreePage surface={args.surface} initialPages={[]} />
        </PageTypeShell>
    ),
};

/**
 * When the search or the status filter matches no page, the tree says so and offers to clear the filter.
 */
export const NoMatches: Story = {
    render: Default.render,
    play: async ({ canvas }) => {
        await userEvent.type(canvas.getByRole("searchbox", { name: "Filter pages" }), "Pricing");
        await expect(await canvas.findByText("No page is called “Pricing”")).toBeVisible();
        await expect(canvas.getByRole("checkbox", { name: "Select all visible pages" })).toHaveAttribute("aria-disabled", "true");
        await userEvent.click(canvas.getByRole("button", { name: "Clear filter" }));
        await expect(await canvas.findByRole("tree", { name: "Pages" })).toBeVisible();
    },
};

/**
 * In a narrow layout, e.g. on a phone, the detail doesn't fit next to the tree. Selecting a node opens it in a bottom sheet instead of
 * below the tree, where a long tree would push it out of reach. The rows show the status as its dot and the actions only on the active
 * and the focused row, so the names keep their room.
 */
export const DetailInBottomSheet: Story = {
    render: (args) => (
        <div className={styles.narrowStage}>
            <PageTreePage surface={args.surface} />
        </div>
    ),
    play: async ({ canvas }) => {
        await userEvent.click(within(canvas.getByRole("tree", { name: "Pages" })).getByText("Benefits"));
        const sheet = await screen.findByRole("dialog", { name: "Benefits" });
        await expect(within(sheet).getByRole("switch", { name: /Published/ })).toBeVisible();
        await userEvent.click(within(sheet).getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Benefits" })).toBeNull());
    },
};

/**
 * The tree's card on a solid surface, e.g. over a busy background.
 */
export const SolidSurface: Story = {
    args: { surface: "solid" },
    render: Default.render,
};

/**
 * Without the card, the toolbar and the tree sit on the page, e.g. inside a card of your own.
 */
export const WithoutSurface: Story = {
    args: { surface: "none" },
    render: Default.render,
};

/**
 * The regions of the page tree and the draft's rules.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection title="Structure">
                <div className={styles.structure}>
                    <StructureFrame>
                        <TreeDetailLayout
                            className={styles.structureLayout}
                            header={<StructureRegion number={1} label="Page header" variant="dashed" />}
                            toolbar={<StructureRegion number={2} label="Select all visible · search · status · expand" />}
                            detail={
                                <StructureRegion
                                    number={4}
                                    label="Detail of the active page, or summary of the checked pages"
                                    variant="accent"
                                    className={styles.structureDetail}
                                />
                            }
                        >
                            <StructureRegion number={3} label="Tree: status · actions on hover" className={styles.structureTree} />
                        </TreeDetailLayout>
                    </StructureFrame>
                    <PatternLegend
                        items={[
                            { title: "Page header", description: "Scope, count, new page." },
                            {
                                title: "Toolbar",
                                description:
                                    "At the top of the tree's card: select all visible pages, search, status filter, expand and collapse all.",
                            },
                            {
                                title: "Tree",
                                description:
                                    "Status in every row, changed in place; add subpage and more actions on hover. Bulk action bar when pages are checked.",
                            },
                            {
                                title: "Detail",
                                description:
                                    "Path, edit, settings, published and menu switches, properties; a summary while several pages are checked. Sticks while scrolling.",
                            },
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternUses pages={["Tree", "Status, tags & badges", "Selection & toggles", "Menus & messages"]} />
            <PatternRules
                dos={[
                    "Detail on the right, edit only through its button.",
                    "Summary of the checked pages in the detail while more than one is checked.",
                    "Every change at once, with Undo in the toast.",
                ]}
                donts={["Detail as a dialog.", "A tree without a filter for more than 50 pages."]}
            />
        </PatternPage>
    ),
};
