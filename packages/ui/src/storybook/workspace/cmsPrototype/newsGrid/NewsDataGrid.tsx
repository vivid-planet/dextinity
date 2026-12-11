import { type ReactNode, useEffect, useRef, useState } from "react";

import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { TableActionsCell } from "../../../../components/table/TableActionsCell";
import { TableBody } from "../../../../components/table/TableBody";
import { TableCell } from "../../../../components/table/TableCell";
import { TableHeader } from "../../../../components/table/TableHeader";
import { TableHeaderCell } from "../../../../components/table/TableHeaderCell";
import { TableRoot } from "../../../../components/table/TableRoot";
import { TableRow } from "../../../../components/table/TableRow";
import { TableRowButton } from "../../../../components/table/TableRowButton";
import { TableRowLink } from "../../../../components/table/TableRowLink";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import type { NewsArticle } from "../cmsData";
import { findColumn, getNextSort, type NewsColumn, type NewsColumnId, newsColumns, type Sort, type SortDirection } from "./newsColumns";
import styles from "./newsGrid.module.scss";
import { describeCondition, type FilterFieldId } from "./newsViews";
import { useClipAboveStickyHeader } from "./useClipAboveStickyHeader";
import { useSortable } from "./useSortable";

function RowActions({ article }: { article: NewsArticle }) {
    const [open, setOpen] = useState(false);
    const prototype = usePrototypeNavigation();
    return (
        <TableActionsCell label={`Actions for ${article.title}`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => prototype?.navigate(`news/${article.id}`)} />
            <MenuItem label="Duplicate" icon={<Icon name="copy" />} />
            <MenuSeparator />
            <MenuItem label="Archive" icon={<Icon name="archive" />} />
            <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" />
        </TableActionsCell>
    );
}

export interface NewsDataGridProps {
    rows: NewsArticle[];
    /** The visible columns, in their order. */
    columnIds: NewsColumnId[];
    sort: Sort | null;
    onSortChange: (sort: Sort | null) => void;
    selectedIds: string[];
    onSelectionChange: (selectedIds: string[]) => void;
    /** Shown instead of the rows when there are none. */
    emptyState: ReactNode;
    /** Above the table, staying in view with the header, e.g. the filters. */
    toolbar?: ReactNode;
    /** Lets people arrange the columns in the header: drag them, or use the menu of each column, and add hidden ones at the end. */
    onColumnIdsChange?: (columnIds: NewsColumnId[]) => void;
    /** Offers a button in the cells of filterable columns that filters by the cell's value. */
    onFilterByValue?: (fieldId: FilterFieldId, value: string) => void;
    /** Opens an article in place instead of following the link of its row, e.g. in a preview next to the table. */
    onOpenRow?: (articleId: string) => void;
    /** The article that is open, marked in the table. */
    openRowId?: string;
}

/** The news as a table: a link per row to the article, sortable column titles, selection, and a menu of actions per row. */
export function NewsDataGrid({
    rows,
    columnIds,
    sort,
    onSortChange,
    selectedIds,
    onSelectionChange,
    emptyState,
    toolbar,
    onColumnIdsChange,
    onFilterByValue,
    onOpenRow,
    openRowId,
}: NewsDataGridProps) {
    const columns = columnIds.map(findColumn);
    const hiddenColumns = newsColumns.filter((column) => !columnIds.includes(column.id));
    const columnSortable = useSortable({
        ids: columnIds,
        onReorder: (ids) => onColumnIdsChange?.(ids),
        getLabel: (id) => findColumn(id).label,
        axis: "horizontal",
    });
    const rowIds = rows.map((article) => article.id);
    const selectedRowCount = rowIds.filter((id) => selectedIds.includes(id)).length;
    const allSelected = rows.length > 0 && selectedRowCount === rows.length;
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

    return (
        <div ref={rootRef} className={styles.dataGrid}>
            <TableRoot
                aria-label="News"
                toolbar={toolbar}
                columnWidths={[
                    { width: 52 },
                    ...columns.map((column) => column.width),
                    { width: "var(--dextinity-table-root-actions-column-width)" },
                ]}
            >
                <TableHeader>
                    <TableHeaderCell>
                        <Checkbox
                            aria-label="Select all"
                            checked={allSelected}
                            indeterminate={selectedRowCount > 0 && !allSelected}
                            onChange={(checked) => {
                                const others = selectedIds.filter((id) => !rowIds.includes(id));
                                onSelectionChange(checked ? [...others, ...rowIds] : others);
                            }}
                        />
                    </TableHeaderCell>
                    {columns.map((column, index) =>
                        onColumnIdsChange != null ? (
                            <TableHeaderCell
                                key={column.id}
                                align={column.align}
                                aria-sort={sort?.columnId === column.id ? sort.direction : undefined}
                                className={styles.arrangeableHeaderCell}
                                {...columnSortable.getItemProps(column.id)}
                            >
                                <ColumnHeader
                                    column={column}
                                    sortDirection={sort?.columnId === column.id ? sort.direction : null}
                                    isFirst={index === 0}
                                    isLast={index === columns.length - 1}
                                    canHide={columns.length > 1}
                                    onSortCycle={() => onSortChange(getNextSort(sort, column.id))}
                                    onSort={(direction) => onSortChange({ columnId: column.id, direction })}
                                    onMove={(delta) => {
                                        const ids = columnIds.filter((id) => id !== column.id);
                                        ids.splice(index + delta, 0, column.id);
                                        onColumnIdsChange(ids);
                                    }}
                                    onHide={() => onColumnIdsChange(columnIds.filter((id) => id !== column.id))}
                                />
                            </TableHeaderCell>
                        ) : (
                            <TableHeaderCell
                                key={column.id}
                                align={column.align}
                                sort={sort?.columnId === column.id ? sort.direction : "none"}
                                onSort={() => onSortChange(getNextSort(sort, column.id))}
                            >
                                {column.label}
                            </TableHeaderCell>
                        ),
                    )}
                    <TableHeaderCell>
                        {onColumnIdsChange != null && hiddenColumns.length > 0 ? (
                            <AddColumnMenu columns={hiddenColumns} onAdd={(id) => onColumnIdsChange([...columnIds, id])} />
                        ) : (
                            <span className={styles.visuallyHidden}>Actions</span>
                        )}
                    </TableHeaderCell>
                </TableHeader>
                <TableBody>
                    {rows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={columns.length + 2}>{emptyState}</TableCell>
                        </TableRow>
                    ) : (
                        rows.map((article) => {
                            const selected = selectedIds.includes(article.id);
                            return (
                                <TableRow key={article.id} selected={selected} data-open={article.id === openRowId ? "" : undefined}>
                                    <TableCell>
                                        <Checkbox
                                            aria-label={`Select ${article.title}`}
                                            checked={selected}
                                            onChange={(checked) =>
                                                onSelectionChange(
                                                    checked ? [...selectedIds, article.id] : selectedIds.filter((id) => id !== article.id),
                                                )
                                            }
                                        />
                                    </TableCell>
                                    {columns.map((column, index) => (
                                        <TableCell key={column.id} align={column.align}>
                                            {index === 0 ? (
                                                onOpenRow != null ? (
                                                    <TableRowButton
                                                        aria-label={`Preview ${article.title}`}
                                                        aria-expanded={article.id === openRowId}
                                                        data-row-id={article.id}
                                                        onClick={() => onOpenRow(article.id)}
                                                    >
                                                        {column.render(article)}
                                                    </TableRowButton>
                                                ) : (
                                                    <TableRowLink href={`#news/${article.id}`}>{column.render(article)}</TableRowLink>
                                                )
                                            ) : onFilterByValue != null && column.filter != null ? (
                                                <FilterableValue column={column} article={article} onFilterByValue={onFilterByValue} />
                                            ) : (
                                                column.render(article)
                                            )}
                                        </TableCell>
                                    ))}
                                    <RowActions article={article} />
                                </TableRow>
                            );
                        })
                    )}
                </TableBody>
            </TableRoot>
            <span className={styles.visuallyHidden} aria-live="polite">
                {columnSortable.announcement}
            </span>
        </div>
    );
}

function ColumnHeader({
    column,
    sortDirection,
    isFirst,
    isLast,
    canHide,
    onSortCycle,
    onSort,
    onMove,
    onHide,
}: {
    column: NewsColumn;
    sortDirection: SortDirection | null;
    isFirst: boolean;
    isLast: boolean;
    canHide: boolean;
    onSortCycle: () => void;
    onSort: (direction: SortDirection) => void;
    onMove: (delta: -1 | 1) => void;
    onHide: () => void;
}) {
    const [open, setOpen] = useState(false);
    return (
        <span className={styles.columnHeader}>
            <Icon name="drag-indicator" className={styles.columnGrip} />
            <button type="button" className={styles.columnSortButton} onClick={onSortCycle}>
                {column.label}
                {sortDirection != null && <Icon name={sortDirection === "ascending" ? "arrow-up" : "arrow-down"} className={styles.columnSortIcon} />}
            </button>
            <Menu
                open={open}
                onOpenChange={setOpen}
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
                <MenuItem label="Sort ascending" icon={<Icon name="arrow-up" />} onClick={() => onSort("ascending")} />
                <MenuItem label="Sort descending" icon={<Icon name="arrow-down" />} onClick={() => onSort("descending")} />
                <MenuSeparator />
                <MenuItem label="Move left" icon={<Icon name="arrow-left" />} disabled={isFirst} onClick={() => onMove(-1)} />
                <MenuItem label="Move right" icon={<Icon name="arrow-right" />} disabled={isLast} onClick={() => onMove(1)} />
                <MenuSeparator />
                <MenuItem
                    label="Hide column"
                    icon={<Icon name="eye-off" />}
                    disabled={!canHide}
                    disabledReason="The table needs at least one column."
                    onClick={onHide}
                />
            </Menu>
        </span>
    );
}

function AddColumnMenu({ columns, onAdd }: { columns: NewsColumn[]; onAdd: (columnId: NewsColumnId) => void }) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton size="small" variant="text" color="secondary" aria-label="Add a column">
                    <Icon name="plus" />
                </IconButton>
            }
        >
            {columns.map((column) => (
                <MenuItem key={column.id} label={column.label} onClick={() => onAdd(column.id)} />
            ))}
        </Menu>
    );
}

function FilterableValue({
    column,
    article,
    onFilterByValue,
}: {
    column: NewsColumn;
    article: NewsArticle;
    onFilterByValue: (fieldId: FilterFieldId, value: string) => void;
}) {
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
