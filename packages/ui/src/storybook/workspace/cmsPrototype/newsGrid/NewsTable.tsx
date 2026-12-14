import {
    type ColumnVisibilityState,
    createColumnHelper,
    functionalUpdate,
    type OnChangeFn,
    type PaginationState,
    type ReactTable,
    type RowSelectionState,
    type SortingState,
} from "@tanstack/react-table";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef } from "react";

import { Icon } from "../../../../components/icon/Icon";
import { TableRowButton } from "../../../../components/table/TableRowButton";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { actionsColumn } from "../../../../table/table/actionsColumn";
import { selectionColumn } from "../../../../table/table/selectionColumn";
import { Table, type TableColumnMeta } from "../../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../../table/table/useTable";
import type { NewsArticle } from "../cmsData";
import { defaultSort, type NewsColumn, type NewsColumnId, newsColumns, type Sort } from "./newsColumns";
import { RowActions } from "./NewsDataGrid";
import styles from "./newsGrid.module.scss";
import { describeCondition, type FilterFieldId, type ViewState } from "./newsViews";
import { useClipAboveStickyHeader } from "./useClipAboveStickyHeader";

interface NewsTableContextValue {
    firstColumnId: NewsColumnId | undefined;
    openRowId: string | undefined;
    onOpenRow: (articleId: string) => void;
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
    if (column.id === firstColumnId) {
        return (
            <TableRowButton
                aria-label={`Preview ${article.title}`}
                aria-expanded={article.id === openRowId}
                data-row-id={article.id}
                onClick={() => onOpenRow(article.id)}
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

const columnHelper = createColumnHelper<DefaultTableFeatures, NewsArticle>();

const leadingColumns = [columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` }))];

const trailingColumns = [
    columnHelper.display({
        ...actionsColumn(),
        cell: ({ row }) => <RowActions article={row.original} />,
    }),
];

function createDataColumn(column: NewsColumn) {
    const { width, minWidth } = column.width;
    const meta: TableColumnMeta = { align: column.align, label: column.label, width: typeof width === "string" ? width : undefined };
    return columnHelper.accessor(column.getSortValue, {
        id: column.id,
        header: column.label,
        size: typeof width === "number" ? width : undefined,
        minSize: typeof minWidth === "number" ? minWidth : undefined,
        meta,
        cell: ({ row }) => <NewsCell column={column} article={row.original} />,
    });
}

const dataColumns = Object.fromEntries(newsColumns.map((column) => [column.id, createDataColumn(column)]));

function toSorting({ sort, thenBy = [] }: Pick<ViewState, "sort" | "thenBy">): SortingState {
    return [sort ?? defaultSort, ...thenBy].map(({ columnId, direction }) => ({ id: columnId, desc: direction === "descending" }));
}

function fromSorting(sorting: SortingState): Pick<ViewState, "sort" | "thenBy"> {
    const sorts = sorting.map(({ id, desc }): Sort => ({ columnId: id as NewsColumnId, direction: desc ? "descending" : "ascending" }));
    return { sort: sorts[0] ?? null, thenBy: sorts.length > 1 ? sorts.slice(1) : undefined };
}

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
 * The TanStack table of News v4. The view holds the sorting and the visible columns, in their order; the page sorts, filters, and pages
 * the articles itself, so that the preview steps through them in the same order.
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
    const sorting = toSorting(view);
    const rowSelection: RowSelectionState = Object.fromEntries(selectedIds.map((id) => [id, true]));

    const onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState> = (updater) => {
        const next = functionalUpdate(updater, columnVisibility);
        const kept = view.columnIds.filter((id) => next[id] !== false);
        const added = newsColumns.map((column) => column.id).filter((id) => next[id] !== false && !kept.includes(id));
        onViewChange({ ...view, columnIds: [...kept, ...added] });
    };
    const onSortingChange: OnChangeFn<SortingState> = (updater) => {
        onViewChange({ ...view, ...fromSorting(functionalUpdate(updater, sorting)) });
    };
    const onRowSelectionChange: OnChangeFn<RowSelectionState> = (updater) => {
        const next = functionalUpdate(updater, rowSelection);
        onSelectionChange(Object.keys(next).filter((id) => next[id]));
    };

    return useTable({
        columns,
        data: rows,
        getRowId: (article) => article.id,
        manualSorting: true,
        manualFiltering: true,
        manualPagination: true,
        rowCount: total,
        state: { columnVisibility, sorting, rowSelection, pagination },
        onColumnVisibilityChange,
        onSortingChange,
        onRowSelectionChange,
        onPaginationChange: (updater) => onPaginationChange(functionalUpdate(updater, pagination)),
    });
}

interface NewsTableProps {
    table: ReactTable<DefaultTableFeatures, NewsArticle>;
    /** Shown instead of the rows when there are none. */
    emptyState: ReactNode;
    /** The article that is open in the preview, marked in the table. */
    openRowId?: string;
    /** Opens an article in the preview next to the table. */
    onOpenRow: (articleId: string) => void;
    /** Filters by the value of a cell, from the button in the cells of filterable columns. */
    onFilterByValue: (fieldId: FilterFieldId, value: string) => void;
}

/** The news of v4 in `Table`: sorting by several columns, Shift to select a range of rows, and a preview per row. */
export function NewsTable({ table, emptyState, openRowId, onOpenRow, onFilterByValue }: NewsTableProps) {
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
        <NewsTableContext.Provider value={{ firstColumnId, openRowId, onOpenRow, onFilterByValue }}>
            <div ref={rootRef} className={styles.dataGrid}>
                <Table
                    table={table}
                    aria-label="News"
                    emptyState={emptyState}
                    getRowProps={(row) => ({ "data-open": row.id === openRowId ? "" : undefined })}
                />
            </div>
        </NewsTableContext.Provider>
    );
}
