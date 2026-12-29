import { type ColumnFiltersState, createColumnHelper, type PaginationState, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import { BulkActionBar } from "../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { TableRowLink } from "../../../components/table/TableRowLink";
import { actionsColumn } from "../../../table/table/actionsColumn";
import { selectionColumn } from "../../../table/table/selectionColumn";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { usePrototypeNavigation } from "../../pageTypes/prototypeNavigation";
import { applyScenario, getCopyId, lengthen, ScenarioContent, useScenario } from "../../scenario";
import { type ContentStatus, type NewsArticle, newsArticles, newsCategories } from "./cmsData";
import styles from "./cmsPrototype.module.scss";
import { useCmsAccess } from "./users/CmsAccessContext";
import { formatSite } from "./users/contentScope";

const statusFilters: { value: ContentStatus | undefined; label: string }[] = [
    { value: undefined, label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

export function formatArticleDate(isoDate: string) {
    return new Date(isoDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function ArticleActionsCell({ article }: { article: NewsArticle }) {
    const [open, setOpen] = useState(false);
    const prototype = usePrototypeNavigation();
    const { can } = useCmsAccess();
    const canEdit = can("News.update");
    const canPublish = can("News.publish");
    return (
        <TableActionsCell label={`Actions for ${article.title}`} open={open} onOpenChange={setOpen}>
            <MenuItem
                label={canEdit ? "Edit" : "Open"}
                icon={<Icon name={canEdit ? "edit" : "arrow-right"} />}
                onClick={() => prototype?.navigate(`news/${article.id}`)}
            />
            {canEdit && <MenuItem label="Duplicate" icon={<Icon name="copy" />} />}
            {canPublish && (
                <>
                    <MenuSeparator />
                    <MenuItem label="Archive" icon={<Icon name="archive" />} />
                </>
            )}
        </TableActionsCell>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, NewsArticle>();
const columns = columnHelper.columns([
    columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
    columnHelper.accessor("title", {
        header: "Title",
        minSize: 240,
        cell: ({ row }) => (
            <span className={styles.articleCell}>
                <img src={row.original.image} alt="" className={styles.articleThumbnail} />
                <TableRowLink href={`#news/${row.original.id}`} className={styles.strong}>
                    {row.original.title}
                </TableRowLink>
            </span>
        ),
    }),
    columnHelper.accessor("category", {
        header: "Category",
        size: 120,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.accessor("author", {
        header: "Author",
        size: 160,
        enableGlobalFilter: false,
        cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
    }),
    columnHelper.accessor("date", {
        header: "Date",
        size: 130,
        sortDescFirst: true,
        enableGlobalFilter: false,
        cell: ({ getValue }) => <span className={styles.muted}>{formatArticleDate(getValue())}</span>,
    }),
    columnHelper.accessor("status", {
        header: "Status",
        size: 140,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ getValue }) => <StatusIndicator status={getValue()} />,
    }),
    columnHelper.display({ ...actionsColumn(), cell: ({ row }) => <ArticleActionsCell article={row.original} /> }),
]);
// Without the right to publish, there is nothing to select articles for. Without any right to change them, the title already opens them
const readOnlyColumns = columns.slice(1, -1);
const columnsWithoutSelection = columns.slice(1);

export function CmsNews() {
    const { can, site } = useCmsAccess();
    const canEdit = can("News.update");
    const canPublish = can("News.publish");
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }]);
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const scenario = useScenario();
    // TanStack goes back to the first page whenever `data` is a new array
    const articles = useMemo(
        () =>
            applyScenario(newsArticles, scenario, {
                copy: (article, round) => ({ ...article, id: getCopyId(article.id, round), title: `${article.title} (${round + 1})` }),
                stretch: (article) => ({ ...article, title: lengthen(article.title), author: lengthen(article.author) }),
            }),
        [scenario],
    );

    const table = useTable({
        columns: canPublish ? columns : canEdit ? columnsWithoutSelection : readOnlyColumns,
        data: articles,
        getRowId: (article) => article.id,
        state: { globalFilter, columnFilters, rowSelection, sorting, pagination },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
        onRowSelectionChange: setRowSelection,
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
    });
    const statusColumn = table.getColumn("status");
    const categoryColumn = table.getColumn("category");

    function resetFilters() {
        table.setGlobalFilter("");
        table.resetColumnFilters(true);
    }

    return (
        <PageTypeShell currentId="news">
            <ListLayout
                header={
                    <PageHeader
                        eyebrow="Structured data"
                        title="News"
                        subtitle={`${articles.length} articles in ${formatSite(site)}`}
                        secondaryActions={[{ label: "Export", icon: <Icon name="download" /> }]}
                        primaryAction={canEdit ? { label: "New article", icon: <Icon name="plus" />, href: "#news/new" } : undefined}
                    />
                }
                toolbar={
                    <FilterBar searchValue={globalFilter} onSearchChange={(value) => table.setGlobalFilter(value)} resultCount={table.getRowCount()}>
                        {statusFilters.map((filter) => (
                            <FilterChip
                                key={filter.label}
                                selected={statusColumn?.getFilterValue() === filter.value}
                                onClick={() => statusColumn?.setFilterValue(filter.value)}
                                count={
                                    filter.value == null
                                        ? statusColumn?.getFacetedRowModel().rows.length
                                        : (statusColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                                }
                                startAdornment={filter.value == null ? undefined : <StatusIndicator status={filter.value} decorative />}
                            >
                                {filter.label}
                            </FilterChip>
                        ))}
                        {newsCategories.map((value) => {
                            const selected = categoryColumn?.getFilterValue() === value;
                            return (
                                <FilterChip
                                    key={value}
                                    selected={selected}
                                    onClick={() => categoryColumn?.setFilterValue(selected ? undefined : value)}
                                    count={categoryColumn?.getFacetedUniqueValues().get(value) ?? 0}
                                >
                                    {value}
                                </FilterChip>
                            );
                        })}
                    </FilterBar>
                }
            >
                {scenario === "error" ? (
                    <ScenarioContent scenario={scenario} />
                ) : (
                    <>
                        <Table
                            aria-label="News"
                            table={table}
                            loading={scenario === "loading"}
                            emptyState={
                                articles.length === 0 ? (
                                    <EmptyState
                                        icon={<Icon name="news" />}
                                        title="No articles yet"
                                        description="Articles appear here once they are created, newest first."
                                        actions={
                                            canEdit && (
                                                <Button size="small" startIcon={<Icon name="plus" />} href="#news/new">
                                                    New article
                                                </Button>
                                            )
                                        }
                                    />
                                ) : (
                                    <EmptyState
                                        icon={<Icon name="search" />}
                                        title="No matching articles"
                                        description="Check the spelling or reset the filters."
                                        actions={
                                            <Button variant="outlined" color="secondary" size="small" onClick={resetFilters}>
                                                Reset filters
                                            </Button>
                                        }
                                    />
                                )
                            }
                        />
                        {canPublish && (
                            <BulkActionBar
                                count={Object.keys(rowSelection).length}
                                onClear={() => setRowSelection({})}
                                actions={[
                                    { label: "Publish", icon: <Icon name="check" />, onClick: () => setRowSelection({}) },
                                    { label: "Archive", icon: <Icon name="archive" />, onClick: () => setRowSelection({}) },
                                ]}
                            />
                        )}
                    </>
                )}
            </ListLayout>
        </PageTypeShell>
    );
}
