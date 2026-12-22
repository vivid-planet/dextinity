import { type ReactNode, useRef, useState } from "react";

import { Checkbox } from "../../../../components/checkbox/Checkbox";
import { Icon } from "../../../../components/icon/Icon";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { TableActionsCell } from "../../../../components/table/TableActionsCell";
import { TableBody } from "../../../../components/table/TableBody";
import { TableCell } from "../../../../components/table/TableCell";
import { TableHeader } from "../../../../components/table/TableHeader";
import { TableHeaderCell } from "../../../../components/table/TableHeaderCell";
import { TableRoot } from "../../../../components/table/TableRoot";
import { TableRow } from "../../../../components/table/TableRow";
import { TableRowLink } from "../../../../components/table/TableRowLink";
import { usePrototypeNavigation } from "../../../pageTypes/prototypeNavigation";
import type { NewsArticle } from "../cmsData";
import { findColumn, getNextSort, type NewsColumnId, type Sort } from "./newsColumns";
import styles from "./newsGrid.module.scss";
import { useClipAboveStickyHeader } from "./useClipAboveStickyHeader";

export function RowActions({ article }: { article: NewsArticle }) {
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
}

/** The news as a table: a link per row to the article, sortable column titles, selection, and a menu of actions per row. */
export function NewsDataGrid({ rows, columnIds, sort, onSortChange, selectedIds, onSelectionChange, emptyState, toolbar }: NewsDataGridProps) {
    const columns = columnIds.map(findColumn);
    const rowIds = rows.map((article) => article.id);
    const selectedRowCount = rowIds.filter((id) => selectedIds.includes(id)).length;
    const allSelected = rows.length > 0 && selectedRowCount === rows.length;
    const rootRef = useRef<HTMLDivElement>(null);
    useClipAboveStickyHeader(rootRef);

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
                    {columns.map((column) => (
                        <TableHeaderCell
                            key={column.id}
                            align={column.align}
                            sort={sort?.columnId === column.id ? sort.direction : "none"}
                            onSort={() => onSortChange(getNextSort(sort, column.id))}
                        >
                            {column.label}
                        </TableHeaderCell>
                    ))}
                    <TableHeaderCell>
                        <span className={styles.visuallyHidden}>Actions</span>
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
                                <TableRow key={article.id} selected={selected}>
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
                                                <TableRowLink href={`#news/${article.id}`}>{column.render(article)}</TableRowLink>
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
        </div>
    );
}
