import { createColumnHelper, type RowSelectionState } from "@tanstack/react-table";
import { useState } from "react";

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
import { Pagination } from "../../../components/pagination/Pagination";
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

const statusFilters: { value: ContentStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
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
    return (
        <TableActionsCell label={`Actions for ${article.title}`} open={open} onOpenChange={setOpen}>
            <MenuItem label="Edit" icon={<Icon name="edit" />} onClick={() => prototype?.navigate(`news/${article.id}`)} />
            <MenuItem label="Duplicate" icon={<Icon name="copy" />} />
            <MenuSeparator />
            <MenuItem label="Archive" icon={<Icon name="archive" />} />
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
    columnHelper.accessor("category", { header: "Category", size: 120, cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span> }),
    columnHelper.accessor("author", { header: "Author", size: 160, cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span> }),
    columnHelper.accessor("date", {
        header: "Date",
        size: 130,
        cell: ({ getValue }) => <span className={styles.muted}>{formatArticleDate(getValue())}</span>,
    }),
    columnHelper.accessor("status", { header: "Status", size: 140, cell: ({ getValue }) => <StatusIndicator status={getValue()} /> }),
    columnHelper.display({ ...actionsColumn(), cell: ({ row }) => <ArticleActionsCell article={row.original} /> }),
]);

export function CmsNews() {
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<ContentStatus | "all">("all");
    const [category, setCategory] = useState<string | null>(null);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const scenario = useScenario();
    const articles = applyScenario(newsArticles, scenario, {
        copy: (article, round) => ({ ...article, id: getCopyId(article.id, round), title: `${article.title} (${round + 1})` }),
        stretch: (article) => ({ ...article, title: lengthen(article.title), author: lengthen(article.author) }),
    });

    const matches = articles.filter(
        (article) => article.title.toLowerCase().includes(search.toLowerCase()) && (category == null || article.category === category),
    );
    const countFor = (value: ContentStatus | "all") => matches.filter((article) => value === "all" || article.status === value).length;
    const results = matches.filter((article) => status === "all" || article.status === status).sort((a, b) => b.date.localeCompare(a.date));
    const pageRows = results.slice((page - 1) * pageSize, page * pageSize);
    const table = useTable({
        columns,
        data: pageRows,
        getRowId: (article) => article.id,
        state: { rowSelection },
        onRowSelectionChange: setRowSelection,
    });

    function changeFilters(change: () => void) {
        change();
        setPage(1);
        setRowSelection({});
    }

    function resetFilters() {
        changeFilters(() => {
            setSearch("");
            setStatus("all");
            setCategory(null);
        });
    }

    return (
        <PageTypeShell currentId="news">
            <ListLayout
                header={
                    <PageHeader
                        eyebrow="Structured data"
                        title="News"
                        subtitle={`${articles.length} articles in Austria · German`}
                        secondaryActions={[{ label: "Export", icon: <Icon name="download" /> }]}
                        primaryAction={{ label: "New article", icon: <Icon name="plus" />, href: "#news/new" }}
                    />
                }
                toolbar={
                    <FilterBar searchValue={search} onSearchChange={(value) => changeFilters(() => setSearch(value))} resultCount={results.length}>
                        {statusFilters.map((filter) => (
                            <FilterChip
                                key={filter.value}
                                selected={status === filter.value}
                                onClick={() => changeFilters(() => setStatus(filter.value))}
                                count={countFor(filter.value)}
                                startAdornment={filter.value === "all" ? undefined : <StatusIndicator status={filter.value} decorative />}
                            >
                                {filter.label}
                            </FilterChip>
                        ))}
                        {newsCategories.map((value) => (
                            <FilterChip
                                key={value}
                                selected={category === value}
                                onClick={() => changeFilters(() => setCategory(category === value ? null : value))}
                            >
                                {value}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                {scenario === "error" ? (
                    <ScenarioContent scenario={scenario} />
                ) : (
                    <div className={styles.list}>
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
                                            <Button size="small" startIcon={<Icon name="plus" />} href="#news/new">
                                                New article
                                            </Button>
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
                        <BulkActionBar
                            count={Object.keys(rowSelection).length}
                            onClear={() => setRowSelection({})}
                            actions={[
                                { label: "Publish", icon: <Icon name="check" />, onClick: () => setRowSelection({}) },
                                { label: "Archive", icon: <Icon name="archive" />, onClick: () => setRowSelection({}) },
                            ]}
                        />
                        {scenario !== "loading" && (
                            <Pagination
                                page={page}
                                pageSize={pageSize}
                                total={results.length}
                                onPageChange={setPage}
                                onPageSizeChange={(nextPageSize) => {
                                    setPageSize(nextPageSize);
                                    setPage(1);
                                }}
                            />
                        )}
                    </div>
                )}
            </ListLayout>
        </PageTypeShell>
    );
}
