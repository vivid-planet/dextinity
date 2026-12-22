import { createColumnHelper, type OnChangeFn, type SortingState } from "@tanstack/react-table";
import { createContext, useContext } from "react";

import { Badge } from "../../../../components/badge/Badge";
import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Icon } from "../../../../components/icon/Icon";
import { TableCell } from "../../../../components/table/TableCell";
import { actionsColumn } from "../../../../table/table/actionsColumn";
import { Table } from "../../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../../table/table/useTable";
import styles from "./assetLibrary.module.scss";
import { formatBytes, formatModified, kindLabels, type LibraryFolder } from "./assetLibraryData";
import { assetBadges, AssetPreview, ItemMenu, ItemName, itemName, useItemHandlers } from "./LibraryItems";
import { getRelativePath, type LibraryItem } from "./libraryView";

interface AssetTableProps {
    items: LibraryItem[];
    folders: LibraryFolder[];
    sorting: SortingState;
    onSortingChange: OnChangeFn<SortingState>;
    allSelected: boolean;
    someSelected: boolean;
    onSelectAll: (checked: boolean) => void;
    countItems: (folderId: string) => number;
    /** Shows the column with each file's folder, in the flat view. */
    folderColumnFrom?: { folderId: string | null; onOpen: (folderId: string) => void };
}

type AssetTableContextValue = Omit<AssetTableProps, "items" | "sorting" | "onSortingChange">;

const AssetTableContext = createContext<AssetTableContextValue | null>(null);

function useAssetTable() {
    const value = useContext(AssetTableContext);
    if (value == null) {
        throw new Error("The cells of the asset table need an AssetTableContext");
    }
    return value;
}

function SelectAllCheckbox() {
    const { allSelected, someSelected, onSelectAll } = useAssetTable();
    return <Checkbox aria-label="Select all on this page" checked={allSelected} indeterminate={someSelected} onChange={onSelectAll} />;
}

function SelectionCell({ item }: { item: LibraryItem }) {
    const { isSelected, onCheckedChange } = useItemHandlers();
    return (
        <TableCell onClick={(event) => event.stopPropagation()}>
            <Checkbox aria-label={`Select ${itemName(item)}`} checked={isSelected(item.id)} onChange={() => onCheckedChange(item)} />
        </TableCell>
    );
}

function FolderLink({ item }: { item: LibraryItem }) {
    const { folders, folderColumnFrom } = useAssetTable();
    if (item.type !== "file" || folderColumnFrom == null) {
        return null;
    }
    return (
        <button
            type="button"
            className={styles.folderLink}
            onClick={(event) => {
                event.stopPropagation();
                folderColumnFrom.onOpen(item.asset.folderId);
            }}
        >
            <Icon name="folder" size="small" />
            <span>{getRelativePath(folders, item.asset.folderId, folderColumnFrom.folderId) || "This folder"}</span>
        </button>
    );
}

function ItemSize({ item }: { item: LibraryItem }) {
    const { countItems } = useAssetTable();
    return <span className={styles.muted}>{item.type === "folder" ? `${countItems(item.folder.id)} items` : formatBytes(item.asset.bytes)}</span>;
}

const columnHelper = createColumnHelper<DefaultTableFeatures, LibraryItem>();

const selectionColumn = columnHelper.display({
    id: "selection",
    header: () => <SelectAllCheckbox />,
    cell: ({ row }) => <SelectionCell item={row.original} />,
    meta: { rendersOwnCell: true, width: "var(--dextinity-table-root-selection-column-width)" },
});

const nameColumn = columnHelper.accessor(itemName, {
    id: "name",
    header: "Name",
    minSize: 240,
    cell: ({ row }) => (
        <span className={styles.nameCell}>
            {row.original.type === "folder" ? (
                <span className={styles.rowFolderIcon} aria-hidden>
                    <Icon name="folder" />
                </span>
            ) : (
                // Too small for the badges and the play mark; the missing alt text shows after the name instead
                <AssetPreview asset={row.original.asset} badges={[]} duration={undefined} className={styles.rowThumbnail} />
            )}
            <ItemName item={row.original} className={styles.rowName} />
            {row.original.type === "file" && assetBadges(row.original.asset).includes("missingAlt") && (
                <Badge variant="warning" tooltip="Alt text missing" />
            )}
        </span>
    ),
});

const folderColumn = columnHelper.display({
    id: "folder",
    header: "Folder",
    size: 200,
    cell: ({ row }) => <FolderLink item={row.original} />,
});

const otherColumns = [
    columnHelper.accessor((item) => (item.type === "folder" ? "Folder" : kindLabels[item.asset.kind]), {
        id: "kind",
        header: "Type",
        size: 120,
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.accessor((item) => (item.type === "file" ? item.asset.bytes : undefined), {
        id: "size",
        header: "Size",
        size: 110,
        cell: ({ row }) => <ItemSize item={row.original} />,
    }),
    columnHelper.accessor((item) => (item.type === "folder" ? item.folder.modified : item.asset.modified), {
        id: "modified",
        header: "Modified",
        size: 130,
        cell: ({ getValue }) => <span className={styles.muted}>{formatModified(getValue())}</span>,
    }),
    columnHelper.display({
        id: "used",
        header: "Used",
        size: 80,
        cell: ({ row }) => (
            <span className={styles.muted}>
                {row.original.type === "file" && row.original.asset.usages.length > 0 ? `${row.original.asset.usages.length}×` : "–"}
            </span>
        ),
    }),
    columnHelper.display({
        ...actionsColumn(),
        cell: ({ row }) => (
            <TableCell align="end">
                <ItemMenu item={row.original} />
            </TableCell>
        ),
    }),
];

// Outside the component: a new `header` or `cell` function on each render would make React mount the cells again, which loses their
// focus and state
const columns = columnHelper.columns([selectionColumn, nameColumn, ...otherColumns]);
const columnsWithFolder = columnHelper.columns([selectionColumn, nameColumn, folderColumn, ...otherColumns]);

/**
 * The list view: one row per folder or file, sortable by one column at a time. The library sorts the items, so that the folders stay
 * first, and pages them, because the tiles view shows the same pages. Its own selection also selects a range of rows with Shift.
 */
export function AssetTable({ items, sorting, onSortingChange, ...contextValue }: AssetTableProps) {
    const handlers = useItemHandlers();
    const table = useTable({
        columns: contextValue.folderColumnFrom == null ? columns : columnsWithFolder,
        data: items,
        getRowId: (item) => item.id,
        state: { sorting },
        onSortingChange,
        manualSorting: true,
        // TanStack would sort Size, a column of numbers, from the largest first. The library always sorts its items, so a click never
        // removes the sort order
        sortDescFirst: false,
        enableSortingRemoval: false,
        enableMultiSort: false,
    });

    return (
        <AssetTableContext.Provider value={contextValue}>
            <Table
                table={table}
                aria-label="Assets"
                getRowProps={({ original: item }) => ({
                    ...(item.type === "folder" ? handlers.getDropTargetProps(item.folder.id, item.folder.name) : {}),
                    selected: handlers.isSelected(item.id),
                    dropTarget: item.type === "folder" && handlers.isDropTarget(item.folder.id),
                    className: styles.row,
                    "data-dragging": handlers.draggingIds.includes(item.id) ? "" : undefined,
                    draggable: handlers.renamingId !== item.id,
                    tabIndex: 0,
                    onClick: (event) => handlers.onItemClick(item, event),
                    onKeyDown: (event) => handlers.onItemKeyDown(item, event),
                    onDragStart: (event) => handlers.onDragStart(item, event),
                    onDragEnd: handlers.onDragEnd,
                })}
            />
        </AssetTableContext.Provider>
    );
}
