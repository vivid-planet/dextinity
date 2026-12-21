import type { Meta, StoryObj } from "@storybook/react-vite";
import { createColumnHelper } from "@tanstack/react-table";
import { createContext, type DragEvent, type KeyboardEvent, type MouseEvent, useContext, useEffect, useRef, useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";

import { PageTypeShell, StructureFrame, StructureRegion } from "../../../storybook/pageTypes/PageTypeShell";
import {
    PatternKeyboardShortcuts,
    PatternLegend,
    PatternPage,
    PatternRules,
    PatternSection,
    PatternUses,
} from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { AssetThumbnail } from "../../assetThumbnail/AssetThumbnail";
import { Breadcrumbs, type BreadcrumbsItem } from "../../breadcrumbs/Breadcrumbs";
import { BulkActionBar } from "../../bulkActionBar/BulkActionBar";
import { Checkbox } from "../../checkbox/Checkbox";
import { Dropzone, type DropzoneUpload } from "../../dropzone/Dropzone";
import { EmptyState } from "../../emptyState/EmptyState";
import { FilterBar } from "../../filterBar/FilterBar";
import { FilterChip } from "../../filterChip/FilterChip";
import { FolderTile } from "../../folderTile/FolderTile";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Menu } from "../../menu/Menu";
import { MenuItem } from "../../menu/MenuItem";
import { MenuSeparator } from "../../menu/MenuSeparator";
import { MenuSubmenu } from "../../menu/MenuSubmenu";
import { PageHeader } from "../../pageHeader/PageHeader";
import { Pagination } from "../../pagination/Pagination";
import { SegmentedControl } from "../../segmentedControl/SegmentedControl";
import { useSelection } from "../../selection/useSelection";
import { Slider } from "../../slider/Slider";
import { TableCell } from "../../table/TableCell";
import { Tooltip } from "../../tooltip/Tooltip";
import { AssetLibraryLayout } from "../AssetLibraryLayout";
import styles from "./AssetLibraryLayout.stories.module.scss";
import {
    folders,
    getFolder,
    getFolderTrail,
    getItemName,
    initialAssets,
    isInFolder,
    type LibraryItem,
    type StoryAsset,
    type StoryAssetType,
} from "./assetLibraryStoryData";

type SmartFilter = "unused" | "archived";
type LibraryView = "tiles" | "list";

const dragType = "application/x-asset-library-items";
const pageSizes = [24, 48, 96];

interface Location {
    folderId: string | null;
    includeSubfolders: boolean;
    search: string;
    smartFilter: SmartFilter | null;
    page: number;
}

/** What the folders and files of the content need from the page: the selection, opening, moving, and dragging. */
interface LibraryActions {
    isSelected: (id: string) => boolean;
    selecting: boolean;
    toggle: (id: string, options?: { range: boolean }) => void;
    open: (item: LibraryItem) => void;
    move: (items: LibraryItem[], folderId: string) => void;
    canMove: (items: LibraryItem[], folderId: string) => boolean;
    setArchived: (items: LibraryItem[], archived: boolean) => void;
    remove: (items: LibraryItem[]) => void;
    /** The items an item's menu acts on: the selection when the item is part of it, else the item alone. */
    getTargets: (item: LibraryItem) => LibraryItem[];
    draggingIds: string[];
    dropTargetId: string | null;
    onDragStart: (item: LibraryItem, event: DragEvent) => void;
    onDragEnd: () => void;
    getDropTargetProps: (folderId: string) => {
        onDragOver: (event: DragEvent) => void;
        onDragLeave: () => void;
        onDrop: (event: DragEvent) => void;
    };
}

const LibraryActionsContext = createContext<LibraryActions | null>(null);

function useLibraryActions() {
    const actions = useContext(LibraryActionsContext);
    if (actions == null) {
        throw new Error("The items of the asset library need a LibraryActionsContext");
    }
    return actions;
}

function describeAsset(asset: StoryAsset) {
    return asset.archived ? `${asset.fileType} · Archived` : `${asset.fileType} · ${asset.size}`;
}

const typeLabels: Record<StoryAssetType, string> = { image: "Image", video: "Video", audio: "Audio", document: "Document" };

/** The folders to move items to, with the path above each one. */
function MoveToFolderItems({ items }: { items: LibraryItem[] }) {
    const actions = useLibraryActions();
    return folders.map((folder) => (
        <MenuItem
            key={folder.id}
            label={getFolderTrail(folder.id)
                .map((ancestor) => ancestor.name)
                .join(" / ")}
            icon={<Icon name="folder" />}
            disabled={!actions.canMove(items, folder.id)}
            onClick={() => actions.move(items, folder.id)}
        />
    ));
}

function ItemMenu({ item }: { item: LibraryItem }) {
    const actions = useLibraryActions();
    const [open, setOpen] = useState(false);
    const [moveOpen, setMoveOpen] = useState(false);
    const targets = actions.getTargets(item);
    const archived = targets.every((target) => target.kind === "file" && target.asset.archived === true);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton variant="text" color="secondary" size="small" aria-label={`Actions for ${getItemName(item)}`}>
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            {targets.length === 1 && (
                <MenuItem label="Open" icon={<Icon name="arrow-right" />} keyboardShortcut="mod+o" onClick={() => actions.open(item)} />
            )}
            <MenuSubmenu label="Move to …" icon={<Icon name="folder" />} open={moveOpen} onOpenChange={setMoveOpen}>
                <MoveToFolderItems items={targets} />
            </MenuSubmenu>
            <MenuSeparator />
            {archived ? (
                <MenuItem label="Restore" icon={<Icon name="restore" />} onClick={() => actions.setArchived(targets, false)} />
            ) : (
                <MenuItem label="Archive" icon={<Icon name="archive" />} onClick={() => actions.setArchived(targets, true)} />
            )}
            <MenuItem
                label="Delete"
                icon={<Icon name="trash" />}
                color="error"
                keyboardShortcut="mod+backspace"
                onClick={() => actions.remove(targets)}
            />
        </Menu>
    );
}

/**
 * A click opens the item, with ⌘ or Ctrl it selects it, with Shift it selects a range. Space selects it, ⌘O or Ctrl+O opens it, and
 * ⌘⌫ or Ctrl+Backspace deletes it.
 */
function getItemHandlers(actions: LibraryActions, item: LibraryItem) {
    return {
        tabIndex: 0,
        draggable: true,
        onClick: (event: MouseEvent) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) {
                actions.toggle(item.id, { range: event.shiftKey });
            } else {
                actions.open(item);
            }
        },
        onKeyDown: (event: KeyboardEvent) => {
            if (event.target !== event.currentTarget) {
                return;
            }
            const mod = event.metaKey || event.ctrlKey;
            if (event.key === " ") {
                event.preventDefault();
                actions.toggle(item.id);
            } else if (mod && event.key.toLowerCase() === "o") {
                event.preventDefault();
                actions.open(item);
            } else if (mod && event.key === "Backspace") {
                event.preventDefault();
                actions.remove(actions.getTargets(item));
            }
        },
        onDragStart: (event: DragEvent) => actions.onDragStart(item, event),
        onDragEnd: actions.onDragEnd,
    };
}

function ItemCheckbox({ item }: { item: LibraryItem }) {
    const actions = useLibraryActions();
    return <Checkbox aria-label={`Select ${getItemName(item)}`} checked={actions.isSelected(item.id)} onChange={() => actions.toggle(item.id)} />;
}

function FolderItem({ item, count }: { item: Extract<LibraryItem, { kind: "folder" }>; count: number }) {
    const actions = useLibraryActions();
    return (
        <FolderTile
            {...getItemHandlers(actions, item)}
            aria-label={getItemName(item)}
            {...actions.getDropTargetProps(item.folder.id)}
            title={item.folder.name}
            meta={count === 1 ? "1 item" : `${count} items`}
            selected={actions.isSelected(item.id)}
            selecting={actions.selecting}
            dropTarget={actions.dropTargetId === item.folder.id}
            checkbox={<ItemCheckbox item={item} />}
            actions={<ItemMenu item={item} />}
            className={actions.draggingIds.includes(item.id) ? styles.dragging : undefined}
        />
    );
}

function FileItem({ item }: { item: Extract<LibraryItem, { kind: "file" }> }) {
    const actions = useLibraryActions();
    const { asset } = item;
    return (
        <AssetThumbnail
            {...getItemHandlers(actions, item)}
            aria-label={getItemName(item)}
            type={asset.type}
            src={asset.src}
            fileType={asset.fileType}
            duration={asset.duration}
            badges={asset.badges}
            title={asset.name}
            meta={describeAsset(asset)}
            selected={actions.isSelected(item.id)}
            selecting={actions.selecting}
            archived={asset.archived}
            checkbox={<ItemCheckbox item={item} />}
            actions={<ItemMenu item={item} />}
            slotProps={{ badge: { tabIndex: -1 } }}
            className={actions.draggingIds.includes(item.id) ? styles.dragging : undefined}
        />
    );
}

function countFolderItems(folderId: string, assets: StoryAsset[]) {
    return (
        folders.filter((folder) => folder.parentId === folderId).length +
        assets.filter((asset) => asset.folderId === folderId && asset.archived !== true).length
    );
}

interface ListContextValue {
    assets: StoryAsset[];
    allSelected: boolean;
    someSelected: boolean;
    onSelectAll: (checked: boolean) => void;
}

const ListContext = createContext<ListContextValue | null>(null);

function useListContext() {
    const value = useContext(ListContext);
    if (value == null) {
        throw new Error("The cells of the asset list need a ListContext");
    }
    return value;
}

function SelectAllCheckbox() {
    const { allSelected, someSelected, onSelectAll } = useListContext();
    return <Checkbox aria-label="Select all on this page" checked={allSelected} indeterminate={someSelected} onChange={onSelectAll} />;
}

function NameCell({ item }: { item: LibraryItem }) {
    return (
        <span className={styles.nameCell}>
            {item.kind === "folder" ? (
                <span className={styles.rowFolderIcon} aria-hidden>
                    <Icon name="folder" />
                </span>
            ) : (
                <AssetThumbnail type={item.asset.type} src={item.asset.src} archived={item.asset.archived} className={styles.rowThumbnail} />
            )}
            {getItemName(item)}
        </span>
    );
}

function SizeCell({ item }: { item: LibraryItem }) {
    const { assets } = useListContext();
    const count = item.kind === "folder" ? countFolderItems(item.folder.id, assets) : 0;
    return <span className={styles.muted}>{item.kind === "folder" ? `${count} items` : item.asset.size}</span>;
}

function ActionsCell({ item }: { item: LibraryItem }) {
    return (
        <TableCell align="end">
            <ItemMenu item={item} />
        </TableCell>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, LibraryItem>();
const columns = columnHelper.columns([
    columnHelper.display({
        id: "selection",
        header: () => <SelectAllCheckbox />,
        cell: ({ row }) => (
            <TableCell onClick={(event) => event.stopPropagation()}>
                <ItemCheckbox item={row.original} />
            </TableCell>
        ),
        meta: { rendersOwnCell: true, width: "var(--dextinity-table-root-selection-column-width)" },
    }),
    columnHelper.accessor(getItemName, { id: "name", header: "Name", minSize: 240, cell: ({ row }) => <NameCell item={row.original} /> }),
    columnHelper.accessor((item) => (item.kind === "folder" ? "Folder" : typeLabels[item.asset.type]), {
        id: "type",
        header: "Type",
        size: 120,
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.display({ id: "size", header: "Size", size: 110, cell: ({ row }) => <SizeCell item={row.original} /> }),
    columnHelper.display({
        id: "used",
        header: "Used",
        size: 80,
        cell: ({ row }) => (
            <span className={styles.muted}>
                {row.original.kind === "file" && row.original.asset.usages > 0 ? `${row.original.asset.usages}×` : "–"}
            </span>
        ),
    }),
    columnHelper.display({
        id: "actions",
        header: "",
        size: 56,
        cell: ({ row }) => <ActionsCell item={row.original} />,
        meta: { rendersOwnCell: true },
    }),
]);

function AssetList({ items }: { items: LibraryItem[] }) {
    const actions = useLibraryActions();
    const table = useTable({ columns, data: items, getRowId: (item) => item.id, enableSorting: false });
    return (
        <Table
            table={table}
            aria-label="Assets"
            getRowProps={({ original: item }) => ({
                ...getItemHandlers(actions, item),
                ...(item.kind === "folder" ? actions.getDropTargetProps(item.folder.id) : {}),
                selected: actions.isSelected(item.id),
                dropTarget: item.kind === "folder" && actions.dropTargetId === item.folder.id,
                className: actions.draggingIds.includes(item.id) ? styles.dragging : undefined,
            })}
        />
    );
}

function getContent(location: Location, assets: StoryAsset[]) {
    const active = assets.filter((asset) => asset.archived !== true);
    const term = location.search.trim().toLowerCase();
    let folderItems = folders.filter((folder) => folder.parentId === location.folderId);
    let files = active.filter((asset) => asset.folderId === location.folderId);
    let mode: "folder" | "flat" | "search" | "smartFilter" = "folder";
    if (term !== "") {
        mode = "search";
        folderItems = folders.filter((folder) => folder.name.toLowerCase().includes(term));
        files = active.filter((asset) => asset.name.toLowerCase().includes(term));
    } else if (location.smartFilter != null) {
        mode = "smartFilter";
        folderItems = [];
        files =
            location.smartFilter === "archived" ? assets.filter((asset) => asset.archived === true) : active.filter((asset) => asset.usages === 0);
    } else if (location.includeSubfolders) {
        mode = "flat";
        folderItems = [];
        files = active.filter((asset) => asset.folderId === location.folderId || isInFolder(asset.folderId, location.folderId));
    }
    const items: LibraryItem[] = [
        ...folderItems.map((folder): LibraryItem => ({ kind: "folder", id: `folder:${folder.id}`, folder })),
        ...files.map((asset): LibraryItem => ({ kind: "file", id: `file:${asset.id}`, asset })),
    ];
    return { mode, items };
}

interface AssetLibraryPageProps {
    initialView?: LibraryView;
    initialLocation?: Partial<Location>;
    initialAssets?: StoryAsset[];
}

function AssetLibraryPage({ initialView = "tiles", initialLocation, initialAssets: startAssets = initialAssets }: AssetLibraryPageProps) {
    const [assets, setAssets] = useState(startAssets);
    const [location, setLocation] = useState<Location>({
        folderId: null,
        includeSubfolders: false,
        search: "",
        smartFilter: null,
        page: 1,
        ...initialLocation,
    });
    const [view, setView] = useState<LibraryView>(initialView);
    const [tileSize, setTileSize] = useState(168);
    const [pageSize, setPageSize] = useState(pageSizes[0]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
    const [draggingIds, setDraggingIds] = useState<string[]>([]);
    const [dropTargetId, setDropTargetId] = useState<string | null>(null);
    const [uploads, setUploads] = useState<Array<DropzoneUpload & { progress: number; folderId: string }>>([]);
    const uploadInputRef = useRef<HTMLInputElement>(null);

    const { mode, items } = getContent(location, assets);
    const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
    const page = Math.min(location.page, pageCount);
    const pageItems = items.slice((page - 1) * pageSize, page * pageSize);
    const selection = useSelection({ ids: pageItems.map((item) => item.id), selectedIds, onSelectionChange: setSelectedIds });
    const itemsById = new Map(items.map((item) => [item.id, item]));
    const selectedItems = selectedIds.flatMap((id) => itemsById.get(id) ?? []);
    const currentFolder = getFolder(location.folderId);
    // Files always live in a folder, so uploads at the top go into Imagery
    const uploadFolderId = location.folderId ?? "imagery";
    const acceptsUploads = mode === "folder" || mode === "flat";

    // A change of the folder, the search, or a filter starts on page 1 and clears the selection
    function go(changes: Partial<Location>) {
        setLocation((current) => ({ ...current, page: 1, ...changes }));
        setSelectedIds([]);
    }

    function openFolder(folderId: string | null) {
        go({ folderId, includeSubfolders: false, search: "", smartFilter: null });
    }

    function updateAssets(targets: LibraryItem[], update: (asset: StoryAsset) => StoryAsset | null) {
        const ids = new Set(targets.flatMap((item) => (item.kind === "file" ? [item.asset.id] : [])));
        setAssets((current) => current.flatMap((asset) => (ids.has(asset.id) ? (update(asset) ?? []) : [asset])));
        setSelectedIds([]);
    }

    const actions: LibraryActions = {
        isSelected: selection.isSelected,
        selecting: selectedIds.length > 0,
        toggle: selection.toggle,
        open: (item) => {
            if (item.kind === "folder") {
                openFolder(item.folder.id);
            }
        },
        canMove: (targets, folderId) =>
            targets.every((item) =>
                item.kind === "folder"
                    ? item.folder.id !== folderId && item.folder.parentId !== folderId && !isInFolder(folderId, item.folder.id)
                    : item.asset.folderId !== folderId,
            ),
        // Moving folders works the same; the story's folders are fixed
        move: (targets, folderId) => updateAssets(targets, (asset) => ({ ...asset, folderId })),
        setArchived: (targets, archived) => updateAssets(targets, (asset) => ({ ...asset, archived })),
        remove: (targets) => updateAssets(targets, () => null),
        getTargets: (item) => (selectedIds.includes(item.id) ? selectedItems : [item]),
        draggingIds,
        dropTargetId,
        onDragStart: (item, event) => {
            const ids = selectedIds.includes(item.id) ? selectedIds : [item.id];
            setDraggingIds(ids);
            event.dataTransfer.setData(dragType, ids.join(","));
            event.dataTransfer.effectAllowed = "move";
        },
        onDragEnd: () => {
            setDraggingIds([]);
            setDropTargetId(null);
        },
        getDropTargetProps: (folderId) => {
            const dragged = draggingIds.flatMap((id) => itemsById.get(id) ?? []);
            return {
                onDragOver: (event) => {
                    if (event.dataTransfer.types.includes(dragType) && dragged.length > 0 && actions.canMove(dragged, folderId)) {
                        event.preventDefault();
                        setDropTargetId(folderId);
                    }
                },
                onDragLeave: () => setDropTargetId((current) => (current === folderId ? null : current)),
                onDrop: (event) => {
                    if (event.dataTransfer.types.includes(dragType)) {
                        event.preventDefault();
                        event.stopPropagation();
                        actions.move(dragged, folderId);
                        actions.onDragEnd();
                    }
                },
            };
        },
    };

    function upload(files: File[]) {
        setUploads((current) => [
            ...current,
            ...files.map((file, index) => ({ id: `upload-${Date.now()}-${index}`, name: file.name, progress: 0, folderId: uploadFolderId })),
        ]);
    }

    // Fakes the progress of the uploads, then adds the files to their folder
    useEffect(() => {
        if (uploads.length === 0) {
            return;
        }
        const timer = window.setTimeout(() => {
            if (uploads.every((item) => item.progress >= 1)) {
                setAssets((current) => [
                    ...current,
                    ...uploads.map((item): StoryAsset => ({
                        id: item.id,
                        name: item.name,
                        folderId: item.folderId,
                        type: "image",
                        src: initialAssets[0].src,
                        fileType: item.name.split(".").at(-1)?.toUpperCase() ?? "",
                        size: "1.2 MB",
                        usages: 0,
                    })),
                ]);
                setUploads([]);
            } else {
                setUploads((current) => current.map((item) => ({ ...item, progress: Math.min(1, item.progress + 0.25) })));
            }
        }, 250);
        return () => window.clearTimeout(timer);
    }, [uploads]);

    const crumbs: BreadcrumbsItem[] = [
        mode === "search" || mode === "smartFilter" || location.folderId != null
            ? { label: "Assets", onClick: () => openFolder(null) }
            : { label: "Assets" },
        ...(mode === "search"
            ? [{ label: `Search “${location.search.trim()}”` }]
            : mode === "smartFilter"
              ? [{ label: location.smartFilter === "unused" ? "Unused" : "Archived" }]
              : getFolderTrail(location.folderId).map((folder, index, trail) =>
                    index === trail.length - 1 ? { label: folder.name } : { label: folder.name, onClick: () => openFolder(folder.id) },
                )),
    ];

    const folderItems = pageItems.filter((item) => item.kind === "folder");
    const fileItems = pageItems.filter((item) => item.kind === "file");

    function renderEmptyState() {
        if (mode === "search") {
            return (
                <EmptyState
                    icon={<Icon name="search" />}
                    title={`Nothing found for “${location.search.trim()}”`}
                    description="Searches the names in all folders."
                />
            );
        }
        if (mode === "smartFilter") {
            return location.smartFilter === "unused" ? (
                <EmptyState icon={<Icon name="check-circle" />} title="Every file is in use" />
            ) : (
                <EmptyState icon={<Icon name="archive" />} title="Nothing archived" />
            );
        }
        return <EmptyState icon={<Icon name="folder" />} title="This folder is empty" description="Drag files here or upload them." />;
    }

    return (
        <LibraryActionsContext.Provider value={actions}>
            <AssetLibraryLayout
                header={
                    <PageHeader
                        eyebrow="Content"
                        title="Assets"
                        subtitle={`${assets.filter((asset) => asset.archived !== true).length} files in ${folders.length} folders · shared by all scopes`}
                        secondaryActions={[{ label: "New folder", icon: <Icon name="folder-add" /> }]}
                        primaryAction={{ label: "Upload", icon: <Icon name="cloud-upload" />, onClick: () => uploadInputRef.current?.click() }}
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={location.search}
                        onSearchChange={(search) => go({ search })}
                        labels={{ search: "Search all assets", searchPlaceholder: "Search all assets" }}
                        actions={
                            <SegmentedControl<LibraryView>
                                aria-label="View"
                                value={view}
                                onChange={setView}
                                options={[
                                    { value: "tiles", icon: <Icon name="grid" />, "aria-label": "Tiles" },
                                    { value: "list", icon: <Icon name="list" />, "aria-label": "List" },
                                ]}
                            />
                        }
                    >
                        <Tooltip content="Show the files of all subfolders in one view">
                            <FilterChip
                                selected={location.includeSubfolders}
                                disabled={mode === "search" || mode === "smartFilter"}
                                onClick={() => go({ includeSubfolders: !location.includeSubfolders })}
                                startAdornment={<Icon name="layers" size="small" />}
                            >
                                Include subfolders
                            </FilterChip>
                        </Tooltip>
                        <FilterChip
                            selected={location.smartFilter === "unused"}
                            onClick={() => go({ smartFilter: location.smartFilter === "unused" ? null : "unused", search: "" })}
                            startAdornment={<Icon name="eye-off" size="small" />}
                        >
                            Unused
                        </FilterChip>
                        <FilterChip
                            selected={location.smartFilter === "archived"}
                            onClick={() => go({ smartFilter: location.smartFilter === "archived" ? null : "archived", search: "" })}
                            startAdornment={<Icon name="archive" size="small" />}
                        >
                            Archived
                        </FilterChip>
                    </FilterBar>
                }
                pathBar={
                    <>
                        {currentFolder != null && (mode === "folder" || mode === "flat") && (
                            <Tooltip content="Up one level">
                                <IconButton
                                    variant="outlined"
                                    color="secondary"
                                    size="small"
                                    aria-label="Up one level"
                                    onClick={() => openFolder(currentFolder.parentId)}
                                >
                                    <Icon name="arrow-up" />
                                </IconButton>
                            </Tooltip>
                        )}
                        <Breadcrumbs items={crumbs} />
                        {mode === "flat" && <span className={styles.flatHint}>incl. subfolders</span>}
                    </>
                }
                footer={
                    <>
                        <Pagination
                            page={page}
                            pageSize={pageSize}
                            total={items.length}
                            pageSizeOptions={pageSizes}
                            onPageChange={(nextPage) => {
                                setLocation((current) => ({ ...current, page: nextPage }));
                                setSelectedIds([]);
                            }}
                            onPageSizeChange={(nextPageSize) => {
                                setPageSize(nextPageSize);
                                go({});
                            }}
                        />
                        {view === "tiles" && (
                            <Slider
                                aria-label="Tile size"
                                min={120}
                                max={300}
                                value={tileSize}
                                onChange={setTileSize}
                                startIcon={<Icon name="image" size="small" />}
                                endIcon={<Icon name="image" />}
                                className={styles.tileSizeSlider}
                            />
                        )}
                    </>
                }
            >
                <input
                    ref={uploadInputRef}
                    type="file"
                    multiple
                    hidden
                    onChange={(event) => {
                        upload(Array.from(event.target.files ?? []));
                        event.target.value = "";
                    }}
                />
                <Dropzone
                    overlay
                    disabled={!acceptsUploads}
                    onFiles={upload}
                    uploads={uploads}
                    labels={{ drop: `Drop files to upload them to “${getFolder(uploadFolderId)?.name}”` }}
                    className={styles.dropzone}
                >
                    {/* ⌘A or Ctrl+A selects all items on the page, Escape clears the selection */}
                    <div className={styles.items} style={{ "--tile-size": `${tileSize}px` }} onKeyDown={selection.onKeyDown}>
                        {pageItems.length === 0 ? (
                            <div className={styles.empty}>{renderEmptyState()}</div>
                        ) : view === "list" ? (
                            <ListContext.Provider
                                value={{
                                    assets,
                                    allSelected: selection.allSelected,
                                    someSelected: selection.someSelected,
                                    onSelectAll: (checked) => (checked ? selection.selectAll() : selection.clear()),
                                }}
                            >
                                <AssetList items={pageItems} />
                            </ListContext.Provider>
                        ) : (
                            <>
                                {folderItems.length > 0 && (
                                    <ul className={styles.folderGrid} aria-label="Folders">
                                        {folderItems.map(
                                            (item) =>
                                                item.kind === "folder" && (
                                                    <li key={item.id}>
                                                        <FolderItem item={item} count={countFolderItems(item.folder.id, assets)} />
                                                    </li>
                                                ),
                                        )}
                                    </ul>
                                )}
                                {fileItems.length > 0 && (
                                    <ul className={styles.fileGrid} aria-label="Files">
                                        {fileItems.map(
                                            (item) =>
                                                item.kind === "file" && (
                                                    <li key={item.id}>
                                                        <FileItem item={item} />
                                                    </li>
                                                ),
                                        )}
                                    </ul>
                                )}
                            </>
                        )}
                    </div>
                </Dropzone>
            </AssetLibraryLayout>
            <BulkActionBar
                count={selectedIds.length}
                onClear={selection.clear}
                actions={[
                    {
                        label: "Move",
                        icon: <Icon name="move" />,
                        open: bulkMoveOpen,
                        onOpenChange: setBulkMoveOpen,
                        menu: <MoveToFolderItems items={selectedItems} />,
                    },
                    { label: "Download", icon: <Icon name="download" />, onClick: () => setSelectedIds([]) },
                    location.smartFilter === "archived"
                        ? { label: "Restore", icon: <Icon name="restore" />, onClick: () => actions.setArchived(selectedItems, false) }
                        : { label: "Archive", icon: <Icon name="archive" />, onClick: () => actions.setArchived(selectedItems, true) },
                    { label: "Delete", icon: <Icon name="trash" />, color: "error", onClick: () => actions.remove(selectedItems) },
                ]}
            />
        </LibraryActionsContext.Provider>
    );
}

const meta = {
    component: AssetLibraryLayout,
    title: "Page types/Asset library",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "The files and folders shared by all scopes, e.g. images, videos, audio files, and documents. The page header sits above a window with the search and filters, the path of the current folder, the folders and files as tiles or as a list, and the paging. In wide windows the window ends at the bottom of the viewport and only its content scrolls.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        header: null,
        children: null,
    },
    argTypes: {
        header: { control: false },
        toolbar: { control: false },
        pathBar: { control: false },
        footer: { control: false },
        fillViewport: { control: "boolean" },
        children: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof AssetLibraryLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The assets of the career portal inside the app frame. Folders are tiles above the files; the path bar goes up and back to any
 * folder above. The search looks through all folders, "Include subfolders" shows the files of all subfolders at once, and "Unused"
 * and "Archived" are examples of filters across all folders. Files dropped onto the content are uploaded to the current folder
 * through a `Dropzone` with `overlay`. A click opens a folder, with ⌘ or Ctrl it selects it; the checkboxes and Space select, and
 * the bulk action bar moves, archives, or deletes the selection. Dragging items onto a folder moves them there. A change of the
 * folder, the search, or a filter clears the selection and goes back to the first page.
 *
 * **Rules**
 *
 * - Do: folders before files; remember the view and the tile size per user.
 * - Don't: nest folders deeper than five levels; delete a file that is in use without saying where.
 */
export const Default: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage />
        </PageTypeShell>
    ),
    play: async ({ canvas, step }) => {
        await step("A click on a folder opens it, the path bar goes back up", async () => {
            await userEvent.click(canvas.getByText("Campaigns"));
            await userEvent.click(await canvas.findByText("Spring 2026"));
            await expect(await canvas.findByText("spring-hero.jpg")).toBeVisible();
            await userEvent.click(canvas.getByRole("button", { name: "Up one level" }));
            await expect(await canvas.findByText("Summer 2026")).toBeVisible();
            await userEvent.click(canvas.getByRole("button", { name: "Assets" }));
            await expect(await canvas.findByText("Careers")).toBeVisible();
        });

        await step("Space selects the focused item and shows the bulk action bar", async () => {
            canvas.getByLabelText("Careers").focus();
            await userEvent.keyboard(" ");
            await expect(canvas.getByRole("checkbox", { name: "Select Careers" })).toBeChecked();
            await waitFor(() => expect(screen.getByRole("button", { name: "Archive" })).toBeVisible());
        });

        await step("The search looks through all folders and clears the selection", async () => {
            await userEvent.type(canvas.getByRole("searchbox", { name: "Search all assets" }), "photo-0");
            await expect(await canvas.findByText("photo-01.jpg")).toBeVisible();
            await expect(canvas.queryByRole("checkbox", { name: "Select Careers" })).toBeNull();
            await userEvent.clear(canvas.getByRole("searchbox", { name: "Search all assets" }));
            await userEvent.type(canvas.getByRole("searchbox", { name: "Search all assets" }), "nothing like this");
            await expect(await canvas.findByText("Nothing found for “nothing like this”")).toBeVisible();
        });
    },
};

/**
 * The list view shows the folders and files as rows of a `Table`, with their type, size, and how often they are used.
 */
export const List: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage initialView="list" initialLocation={{ folderId: "imagery" }} />
        </PageTypeShell>
    ),
};

/**
 * "Include subfolders" shows the files of the folder and of all its subfolders at once.
 */
export const IncludeSubfolders: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage initialLocation={{ folderId: "campaigns", includeSubfolders: true }} />
        </PageTypeShell>
    ),
};

/**
 * Selected files: the checkboxes show on all items, and the bulk action bar moves them to another folder.
 */
export const MoveToFolder: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage initialLocation={{ folderId: "spring" }} />
        </PageTypeShell>
    ),
    play: async ({ canvas }) => {
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select spring-hero.jpg" }));
        await userEvent.click(canvas.getByRole("checkbox", { name: "Select lobby.jpg" }));
        await userEvent.click(await screen.findByRole("button", { name: "Move" }));
        await userEvent.click(await screen.findByRole("menuitem", { name: "Campaigns / Summer 2026" }));
        await waitFor(() => expect(canvas.queryByText("spring-hero.jpg")).toBeNull());
        await expect(canvas.getByText("spring-spot.mp4")).toBeVisible();
    },
};

/**
 * Files dropped onto the content are uploaded to the current folder; the uploads show their progress below the files.
 */
export const Upload: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage initialLocation={{ folderId: "documents" }} />
        </PageTypeShell>
    ),
    play: async ({ canvasElement, canvas }) => {
        const dropzone = canvasElement.querySelector(".dextinityDropzone");
        if (dropzone == null) {
            throw new Error("missing dropzone");
        }
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(["x"], "price-list.pdf", { type: "application/pdf" }));
        dropzone.dispatchEvent(new DragEvent("dragenter", { bubbles: true, cancelable: true, dataTransfer }));
        await waitFor(() => expect(dropzone).toHaveAttribute("data-dragging"));
        dropzone.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer }));
        await expect(await canvas.findByRole("progressbar", { name: "price-list.pdf" })).toBeVisible();
        await waitFor(() => expect(canvas.queryByRole("progressbar")).toBeNull(), { timeout: 3000 });
        await expect(canvas.getByText("price-list.pdf")).toBeVisible();
    },
};

/**
 * An empty folder asks for files to upload.
 */
export const Empty: Story = {
    render: () => (
        <PageTypeShell currentId="assets">
            <AssetLibraryPage initialAssets={[]} initialLocation={{ folderId: "documents" }} />
        </PageTypeShell>
    ),
};

/**
 * The regions of the asset library and the draft's rules.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection title="Structure" description="Assets are shared by all scopes.">
                <div className={styles.structure}>
                    <StructureFrame>
                        <AssetLibraryLayout
                            fillViewport={false}
                            className={styles.structureLayout}
                            header={<StructureRegion number={1} label="Page header · New folder · Upload" variant="dashed" />}
                            toolbar={<StructureRegion number={2} label="Search · tiles | list · filters" />}
                            pathBar={<StructureRegion number={3} label="Up · path" className={styles.structurePath} />}
                            footer={<StructureRegion number={5} label="Paging · tile size" className={styles.structureFooter} />}
                        >
                            <StructureRegion number={4} label="Folders · files" variant="accent" className={styles.structureContent} />
                        </AssetLibraryLayout>
                    </StructureFrame>
                    <PatternLegend
                        items={[
                            { title: "Page header", description: "Scope, count, New folder, Upload." },
                            {
                                title: "Toolbar",
                                description: "Search across all assets, tiles or list, Include subfolders, filters such as Unused and Archived.",
                            },
                            { title: "Path bar", description: "Up one level, the path to the folder. Target for dropping." },
                            { title: "Content", description: "Folders, then files. Multi-select, context menu, drag, drop files to upload." },
                            { title: "Footer", description: "Paging and the tile size." },
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternKeyboardShortcuts
                keyboardShortcuts={[
                    { keyboardShortcut: "Space", description: "Select" },
                    { keyboardShortcut: "mod+o", description: "Open" },
                    { keyboardShortcut: "mod+a", description: "Select all" },
                    { keyboardShortcut: "mod+Backspace", description: "Delete" },
                    { keyboardShortcut: "Escape", description: "Clear the selection" },
                ]}
            />
            <PatternUses pages={["Media & upload", "Menus & messages", "Tables & paging"]} />
            <PatternRules
                dos={["Folders before files.", "Remember the view and the tile size per user."]}
                donts={["Folders deeper than five levels.", "A tree of folders next to the content: the path bar leads through them."]}
            />
        </PatternPage>
    ),
};
