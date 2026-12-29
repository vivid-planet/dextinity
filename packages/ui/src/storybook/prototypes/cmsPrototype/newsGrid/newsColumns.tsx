import type { ReactNode } from "react";

import { StatusIndicator } from "../../../../components/statusIndicator/StatusIndicator";
import type { TableColumnWidth } from "../../../../components/table/TableRoot";
import type { NewsArticle } from "../cmsData";
import { formatArticleDate } from "../CmsNews";
import styles from "./newsGrid.module.scss";
import type { FilterFieldId } from "./newsViews";

export type SortDirection = "ascending" | "descending";

export interface Sort {
    columnId: NewsColumnId;
    direction: SortDirection;
}

export type NewsColumnId = "title" | "category" | "author" | "date" | "status" | "teaser" | "id";

export interface NewsColumn {
    id: NewsColumnId;
    label: string;
    width: TableColumnWidth;
    align?: "start" | "end";
    /** Shows the cell's content; the first column puts it in the row's link. */
    render: (article: NewsArticle) => ReactNode;
    getSortValue: (article: NewsArticle) => string;
    /** The filter whose value a cell of the column can set, e.g. "Category is Press". */
    filter?: { fieldId: FilterFieldId; getValue: (article: NewsArticle) => string };
}

const statusOrder = { published: "0", unpublished: "1", archived: "2" };

export const newsColumns: NewsColumn[] = [
    {
        id: "title",
        label: "Title",
        width: { minWidth: 260 },
        render: (article) => (
            <span className={styles.titleCell}>
                <img src={article.image} alt="" className={styles.thumbnail} />
                <span className={`${styles.strong} ${styles.title}`}>{article.title}</span>
            </span>
        ),
        getSortValue: (article) => article.title.toLowerCase(),
    },
    {
        id: "category",
        label: "Category",
        width: { width: 140 },
        render: (article) => article.category,
        getSortValue: (article) => article.category,
        filter: { fieldId: "category", getValue: (article) => article.category },
    },
    {
        id: "author",
        label: "Author",
        width: { width: 160 },
        render: (article) => article.author,
        getSortValue: (article) => article.author,
        filter: { fieldId: "author", getValue: (article) => article.author },
    },
    {
        id: "date",
        label: "Date",
        width: { width: 136 },
        render: (article) => formatArticleDate(article.date),
        getSortValue: (article) => article.date,
    },
    {
        id: "status",
        label: "Status",
        width: { width: 140 },
        render: (article) => <StatusIndicator status={article.status} />,
        getSortValue: (article) => statusOrder[article.status],
        filter: { fieldId: "status", getValue: (article) => article.status },
    },
    {
        id: "teaser",
        label: "Teaser",
        width: { minWidth: 240 },
        render: (article) => <span className={styles.clamp}>{article.teaser}</span>,
        getSortValue: (article) => article.teaser.toLowerCase(),
    },
    {
        id: "id",
        label: "ID",
        width: { width: 120 },
        render: (article) => <span className={styles.mono}>{article.id}</span>,
        getSortValue: (article) => article.id.padStart(12, "0"),
    },
];

export function findColumn(id: NewsColumnId) {
    const column = newsColumns.find((candidate) => candidate.id === id);
    if (column == null) {
        throw new Error(`Unknown column ${id}`);
    }
    return column;
}

/** A click on a column title sorts ascending, then descending, then not at all. */
export function getNextSort(sort: Sort | null, columnId: NewsColumnId): Sort | null {
    if (sort?.columnId !== columnId) {
        return { columnId, direction: "ascending" };
    }
    return sort.direction === "ascending" ? { columnId, direction: "descending" } : null;
}

/** How the directions of a column read, e.g. "Newest first" for dates. */
export function directionLabels(columnId: NewsColumnId): Record<SortDirection, string> {
    return columnId === "date" ? { ascending: "Oldest first", descending: "Newest first" } : { ascending: "A → Z", descending: "Z → A" };
}

/** The order without a sorted column: newest first. */
export const defaultSort: Sort = { columnId: "date", direction: "descending" };

export function sortArticles(articles: NewsArticle[], sort: Sort | null, thenBy: Sort[] = []) {
    const sorts = [sort ?? defaultSort, ...thenBy];
    return [...articles].sort((a, b) => {
        for (const { columnId, direction } of sorts) {
            const { getSortValue } = findColumn(columnId);
            const difference = getSortValue(a).localeCompare(getSortValue(b));
            if (difference !== 0) {
                return direction === "ascending" ? difference : -difference;
            }
        }
        return 0;
    });
}
