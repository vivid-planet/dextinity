import {
    type ColumnVisibilityState,
    createColumnHelper,
    functionalUpdate,
    type OnChangeFn,
    type PaginationState,
    type ReactTable,
    type RowSelectionState,
} from "@tanstack/react-table";
import {
    createContext,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { Popover } from "../../../../components/popover/Popover";
import { TableRowButton } from "../../../../components/table/TableRowButton";
import { TableRowLink } from "../../../../components/table/TableRowLink";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { actionsColumn } from "../../../../table/table/actionsColumn";
import { selectionColumn } from "../../../../table/table/selectionColumn";
import { Table, type TableColumnMeta } from "../../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../../table/table/useTable";
import type { NewsArticle } from "../cmsData";
import { directionLabels, findColumn, type NewsColumn, type NewsColumnId, newsColumns, type Sort, type SortDirection } from "./newsColumns";
import { RowActions } from "./NewsDataGrid";
import styles from "./newsGrid.module.scss";
import { describeCondition, type FilterFieldId, getSorts, type ViewState, withSorts } from "./newsViews";
import { useClipAboveStickyHeader } from "./useClipAboveStickyHeader";
import { useSortable } from "./useSortable";
import { ColumnArranger } from "./ViewsPanel";

interface NewsTableContextValue {
    firstColumnId: NewsColumnId | undefined;
    /** The columns can be sorted by their menus, moved, hidden, and added; otherwise their titles only sort. */
    arrangeable: boolean;
    sorts: Sort[];
    onSortsChange: (sorts: Sort[]) => void;
    /** The shown columns of the view, in their order. */
    columnIds: NewsColumnId[];
    onColumnIdsChange: (columnIds: NewsColumnId[]) => void;
    columnSortable: ReturnType<typeof useSortable<NewsColumnId>>;
    openRowId: string | undefined;
    onOpenRow?: (articleId: string) => void;
    onFilterByValue: (fieldId: FilterFieldId, value: string) => void;
}

const NewsTableContext = createContext<NewsTableContextValue | null>(null);

function useNewsTableContext() {
    const value = useContext(NewsTableContext);
    if (value == null) {
        throw new Error("The cells of the news table need a NewsTableContext");
    }
    return value;
}

function NewsCell({ column, article }: { column: NewsColumn; article: NewsArticle }) {
    const { firstColumnId, openRowId, onOpenRow, onFilterByValue } = useNewsTableContext();
    if (column.id === firstColumnId && onOpenRow == null) {
        return (
            <TableRowLink href={`#news/${article.id}`} data-row-id={article.id}>
                {column.render(article)}
            </TableRowLink>
        );
    }
    if (column.id === firstColumnId) {
        return (
            <TableRowButton
                aria-label={`Preview ${article.title}`}
                aria-expanded={article.id === openRowId}
                data-row-id={article.id}
                onClick={() => onOpenRow?.(article.id)}
            >
                {column.render(article)}
            </TableRowButton>
        );
    }
    if (column.filter == null) {
        return column.render(article);
    }
    const { fieldId, getValue } = column.filter;
    const value = getValue(article);
    const { field, values } = describeCondition({ fieldId, values: [value] });
    return (
        <span className={styles.filterableValue}>
            {column.render(article)}
            <Tooltip content={`Only ${field} ${values}`}>
                <button
                    type="button"
                    className={styles.cellFilterButton}
                    aria-label={`Filter: ${field} is ${values}`}
                    onClick={() => onFilterByValue(fieldId, value)}
                >
                    <Icon name="filter" />
                </button>
            </Tooltip>
        </span>
    );
}

function addsToSort(event: MouseEvent | KeyboardEvent) {
    return event.shiftKey || event.ctrlKey || event.metaKey;
}

function firstDirectionOf(columnId: NewsColumnId): SortDirection {
    return columnId === "date" ? "descending" : "ascending";
}

function toggled(direction: SortDirection): SortDirection {
    return direction === "ascending" ? "descending" : "ascending";
}

/**
 * The title of a data column. A click sorts by the column alone, Shift+click adds it to the sorting or turns its direction; the
 * menu sorts, moves, and hides the column, and the title can be dragged to another place.
 */
function NewsColumnHeader({ column }: { column: NewsColumn }) {
    const { arrangeable, sorts, onSortsChange, columnIds, onColumnIdsChange, columnSortable } = useNewsTableContext();
    const [menuOpen, setMenuOpen] = useState(false);
    const rootRef = useRef<HTMLSpanElement>(null);
    const sortIndex = sorts.findIndex((sort) => sort.columnId === column.id);
    const sort = sortIndex === -1 ? undefined : sorts[sortIndex];
    const labels = directionLabels(column.id);
    const index = columnIds.indexOf(column.id);

    // `Table` renders the cell without props of its own, so its sorting reaches screen readers through the cell's attribute here
    useLayoutEffect(() => {
        const cell = rootRef.current?.closest("th");
        if (sortIndex === 0 && sort != null) {
            cell?.setAttribute("aria-sort", sort.direction);
        } else {
            cell?.removeAttribute("aria-sort");
        }
    });

    function sortByColumn(addToSort: boolean) {
        if (addToSort) {
            onSortsChange(
                sort == null
                    ? [...sorts, { columnId: column.id, direction: firstDirectionOf(column.id) }]
                    : sorts.map((candidate) => (candidate === sort ? { ...sort, direction: toggled(sort.direction) } : candidate)),
            );
        } else if (sortIndex === 0 && sorts.length === 1) {
            onSortsChange([{ columnId: column.id, direction: toggled(sort?.direction ?? "ascending") }]);
        } else {
            onSortsChange([{ columnId: column.id, direction: sort?.direction ?? firstDirectionOf(column.id) }]);
        }
    }

    function move(delta: -1 | 1) {
        const ids = columnIds.filter((id) => id !== column.id);
        ids.splice(index + delta, 0, column.id);
        onColumnIdsChange(ids);
    }

    const sortButton = (
        <button
            type="button"
            className={styles.columnSortButton}
            aria-describedby={sort != null && sorts.length > 1 ? `news-sort-level-${column.id}` : undefined}
            onClick={(event) => sortByColumn(addsToSort(event))}
            // Chrome fires no click for Ctrl+Enter or ⌘+Enter on a button
            onKeyDown={(event) => {
                if ((event.key === "Enter" || event.key === " ") && addsToSort(event)) {
                    event.preventDefault();
                    sortByColumn(true);
                }
            }}
        >
            {column.label}
            {sort != null && <Icon name={sort.direction === "ascending" ? "arrow-up" : "arrow-down"} className={styles.columnSortIcon} />}
            {sort != null && sorts.length > 1 && (
                <>
                    <span className={styles.columnSortPosition} aria-hidden>
                        {sortIndex + 1}
                    </span>
                    <span id={`news-sort-level-${column.id}`} hidden>
                        Sort level {sortIndex + 1}, {labels[sort.direction]}
                    </span>
                </>
            )}
        </button>
    );

    if (!arrangeable) {
        return (
            <span ref={rootRef} className={styles.columnHeader}>
                {sortButton}
            </span>
        );
    }

    return (
        <span ref={rootRef} className={styles.columnHeader} data-arrangeable="" {...columnSortable.getItemProps(column.id)}>
            <Icon name="drag-indicator" className={styles.columnGrip} />
            {sort == null ? <Tooltip content={`Shift+click to sort by ${column.label} too`}>{sortButton}</Tooltip> : sortButton}
            <Menu
                open={menuOpen}
                onOpenChange={setMenuOpen}
                placement="bottom-start"
                trigger={
                    <IconButton
                        size="small"
                        variant="text"
                        color="secondary"
                        aria-label={`Options for ${column.label}`}
                        className={styles.columnMenuButton}
                    >
                        <Icon name="chevron-down" />
                    </IconButton>
                }
            >
                <MenuItem
                    label={`Sort ${labels.ascending}`}
                    icon={<Icon name="arrow-up" />}
                    onClick={() => onSortsChange([{ columnId: column.id, direction: "ascending" }])}
                />
                <MenuItem
                    label={`Sort ${labels.descending}`}
                    icon={<Icon name="arrow-down" />}
                    onClick={() => onSortsChange([{ columnId: column.id, direction: "descending" }])}
                />
                {sort == null ? (
                    <MenuItem
                        label="Add to sorting"
                        icon={<Icon name="plus" />}
                        onClick={() => onSortsChange([...sorts, { columnId: column.id, direction: firstDirectionOf(column.id) }])}
                    />
                ) : (
                    sorts.length > 1 && (
                        <MenuItem
                            label="Remove from sorting"
                            icon={<Icon name="close" />}
                            onClick={() => onSortsChange(sorts.filter((candidate) => candidate !== sort))}
                        />
                    )
                )}
                <MenuSeparator />
                <MenuItem label="Move left" icon={<Icon name="arrow-left" />} disabled={index === 0} onClick={() => move(-1)} />
                <MenuItem label="Move right" icon={<Icon name="arrow-right" />} disabled={index === columnIds.length - 1} onClick={() => move(1)} />
                <MenuSeparator />
                <MenuItem
                    label="Hide column"
                    icon={<Icon name="eye-off" />}
                    disabled={columnIds.length === 1}
                    disabledReason="The table needs at least one column."
                    onClick={() => onColumnIdsChange(columnIds.filter((id) => id !== column.id))}
                />
            </Menu>
        </span>
    );
}

/** The title of the actions column: a button to show, hide, and arrange the columns. */
function ColumnsHeader() {
    const { arrangeable, columnIds, onColumnIdsChange } = useNewsTableContext();
    const [open, setOpen] = useState(false);
    return (
        <>
            <span className={styles.visuallyHidden}>Actions</span>
            {arrangeable && (
                <Popover
                    open={open}
                    onOpenChange={setOpen}
                    title="Columns"
                    placement="bottom-end"
                    trigger={
                        <IconButton size="small" variant="text" color="secondary" aria-label="Show, hide, and arrange columns">
                            <Icon name="plus" />
                        </IconButton>
                    }
                >
                    <div className={styles.columnsPopover}>
                        <ColumnArranger columnIds={columnIds} onColumnIdsChange={onColumnIdsChange} shownTitle="Shown" />
                    </div>
                </Popover>
            )}
        </>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, NewsArticle>();

const leadingColumns = [columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` }))];

const trailingColumns = [
    columnHelper.display({
        ...actionsColumn(),
        header: () => <ColumnsHeader />,
        cell: ({ row }) => <RowActions article={row.original} />,
    }),
];

function createDataColumn(column: NewsColumn) {
    const { width, minWidth } = column.width;
    const meta: TableColumnMeta = { align: column.align, label: column.label, width: typeof width === "string" ? width : undefined };
    return columnHelper.accessor(column.getSortValue, {
        id: column.id,
        header: () => <NewsColumnHeader column={column} />,
        enableSorting: false,
        size: typeof width === "number" ? width : undefined,
        minSize: typeof minWidth === "number" ? minWidth : undefined,
        meta,
        cell: ({ row }) => <NewsCell column={column} article={row.original} />,
    });
}

const dataColumns = Object.fromEntries(newsColumns.map((column) => [column.id, createDataColumn(column)]));

interface UseNewsTableOptions {
    /** The articles of the current page. */
    rows: NewsArticle[];
    /** The number of articles on all pages. */
    total: number;
    view: ViewState;
    /** The columns to show instead of those of the view, e.g. beside the preview. */
    columnIdsOverride?: NewsColumnId[];
    onViewChange: (view: ViewState) => void;
    pagination: PaginationState;
    onPaginationChange: (pagination: PaginationState) => void;
    selectedIds: string[];
    onSelectionChange: (selectedIds: string[]) => void;
}

/**
 * The TanStack table of News v4. The view holds the visible columns, in their order; the page sorts, filters, and pages the articles
 * itself, so that the preview steps through them in the same order, and the column titles sort the view.
 */
export function useNewsTable({
    rows,
    total,
    view,
    columnIdsOverride,
    onViewChange,
    pagination,
    onPaginationChange,
    selectedIds,
    onSelectionChange,
}: UseNewsTableOptions) {
    const shownColumnIds = columnIdsOverride ?? view.columnIds;
    const columnOrderKey = shownColumnIds.join(",");
    const columns = useMemo(() => {
        const ids = columnOrderKey.split(",");
        const ordered = [...ids, ...newsColumns.map((column) => column.id).filter((id) => !ids.includes(id))];
        return columnHelper.columns([...leadingColumns, ...ordered.map((id) => dataColumns[id]), ...trailingColumns]);
    }, [columnOrderKey]);

    const columnVisibility: ColumnVisibilityState = Object.fromEntries(
        newsColumns.filter((column) => !shownColumnIds.includes(column.id)).map((column) => [column.id, false]),
    );
    const rowSelection: RowSelectionState = Object.fromEntries(selectedIds.map((id) => [id, true]));

    const onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState> = (updater) => {
        const next = functionalUpdate(updater, columnVisibility);
        const kept = view.columnIds.filter((id) => next[id] !== false);
        const added = newsColumns.map((column) => column.id).filter((id) => next[id] !== false && !kept.includes(id));
        onViewChange({ ...view, columnIds: [...kept, ...added] });
    };
    const onRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
        const next = functionalUpdate(updater, rowSelection);
        onSelectionChange(Object.keys(next).filter((id) => next[id]));
    };

    return useTable({
        columns,
        data: rows,
        getRowId: (article) => article.id,
        manualFiltering: true,
        manualPagination: true,
        rowCount: total,
        state: { columnVisibility, rowSelection, pagination },
        onColumnVisibilityChange,
        onRowSelectionChange,
        onPaginationChange: (updater) => onPaginationChange(functionalUpdate(updater, pagination)),
    });
}

interface NewsTableProps {
    table: ReactTable<DefaultTableFeatures, NewsArticle>;
    /** The view that the column titles sort and arrange. */
    view: ViewState;
    onViewChange: (view: ViewState) => void;
    /** The columns can be moved, hidden, and added in the header, e.g. not while the table narrows beside the preview. */
    arrangeable: boolean;
    /** Shown instead of the rows when there are none. */
    emptyState: ReactNode;
    /** The article that is open in the preview, marked in the table. */
    openRowId?: string;
    /** Opens an article in the preview next to the table; without it, a row links to the article's detail page. */
    onOpenRow?: (articleId: string) => void;
    /** Filters by the value of a cell, from the button in the cells of filterable columns. */
    onFilterByValue: (fieldId: FilterFieldId, value: string) => void;
}

/**
 * The news of v4 in `Table`: titles to sort by several columns and to arrange the columns, Shift to select a range of rows, and a
 * preview per row.
 */
export function NewsTable({ table, view, onViewChange, arrangeable, emptyState, openRowId, onOpenRow, onFilterByValue }: NewsTableProps) {
    const columnIds = view.columnIds;
    const onColumnIdsChange = (ids: NewsColumnId[]) => onViewChange({ ...view, columnIds: ids });
    const columnSortable = useSortable({
        ids: columnIds,
        onReorder: onColumnIdsChange,
        getLabel: (id) => findColumn(id).label,
        canHide: () => false,
        axis: "horizontal",
    });
    const rootRef = useRef<HTMLDivElement>(null);
    useClipAboveStickyHeader(rootRef);

    // Stepping through the articles with J and K moves the focus along, if it was on a row, so it doesn't stay on the one left
    useEffect(() => {
        const root = rootRef.current;
        if (openRowId == null || root == null || !root.contains(document.activeElement)) {
            return;
        }
        root.querySelector<HTMLElement>(`[data-row-id="${openRowId}"]`)?.focus();
    }, [openRowId]);

    const firstColumnId = table.getVisibleLeafColumns().find((column) => column.accessorFn != null)?.id as NewsColumnId | undefined;

    return (
        <NewsTableContext.Provider
            value={{
                firstColumnId,
                arrangeable,
                sorts: getSorts(view),
                onSortsChange: (sorts) => onViewChange(withSorts(view, sorts)),
                columnIds,
                onColumnIdsChange,
                columnSortable,
                openRowId,
                onOpenRow,
                onFilterByValue,
            }}
        >
            <div ref={rootRef} className={styles.dataGrid}>
                <Table
                    table={table}
                    aria-label="News"
                    emptyState={emptyState}
                    getRowProps={(row) => ({ "data-open": row.id === openRowId ? "" : undefined })}
                />
                <span className={styles.visuallyHidden} aria-live="polite">
                    {columnSortable.announcement}
                </span>
            </div>
        </NewsTableContext.Provider>
    );
}
