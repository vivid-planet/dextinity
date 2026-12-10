import { useState } from "react";

import { BulkActionBar } from "../../../../components/bulkActionBar/BulkActionBar";
import { FilterBar } from "../../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../../components/filterChip/FilterChip";
import { Icon } from "../../../../components/icon/Icon";
import { ListLayout } from "../../../../components/listLayout/ListLayout";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Pagination } from "../../../../components/pagination/Pagination";
import { StatusIndicator } from "../../../../components/statusIndicator/StatusIndicator";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { ScenarioContent } from "../../../scenario";
import { type ContentStatus, newsCategories } from "../cmsData";
import { type Sort, sortArticles } from "./newsColumns";
import { NewsDataGrid } from "./NewsDataGrid";
import { NewsEmptyState } from "./NewsEmptyState";
import styles from "./newsGrid.module.scss";
import { useNewsArticles } from "./useNewsArticles";

const statusFilters: { value: ContentStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

const defaultColumnIds = ["title", "category", "author", "date", "status"] as const;

/** News, variant 1: a search and quick filters for the most common cuts, above a sortable table. */
export function CmsNewsV1() {
    const { articles, scenario } = useNewsArticles();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<ContentStatus | "all">("all");
    const [category, setCategory] = useState<string | null>(null);
    const [sort, setSort] = useState<Sort | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const matches = articles.filter(
        (article) => article.title.toLowerCase().includes(search.toLowerCase()) && (category == null || article.category === category),
    );
    const countFor = (value: ContentStatus | "all") => matches.filter((article) => value === "all" || article.status === value).length;
    const results = sortArticles(
        matches.filter((article) => status === "all" || article.status === status),
        sort,
    );
    const pageRows = results.slice((page - 1) * pageSize, page * pageSize);

    function resetFilters() {
        setSearch("");
        setStatus("all");
        setCategory(null);
        setPage(1);
    }

    return (
        <PageTypeShell currentId="news-v1">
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
                    <FilterBar
                        searchValue={search}
                        onSearchChange={(value) => {
                            setSearch(value);
                            setPage(1);
                        }}
                        resultCount={results.length}
                    >
                        {statusFilters.map((filter) => (
                            <FilterChip
                                key={filter.value}
                                selected={status === filter.value}
                                onClick={() => {
                                    setStatus(filter.value);
                                    setPage(1);
                                }}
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
                                onClick={() => {
                                    setCategory(category === value ? null : value);
                                    setPage(1);
                                }}
                            >
                                {value}
                            </FilterChip>
                        ))}
                    </FilterBar>
                }
            >
                <ScenarioContent scenario={scenario}>
                    <div className={styles.grid}>
                        <NewsDataGrid
                            rows={pageRows}
                            columnIds={[...defaultColumnIds]}
                            sort={sort}
                            onSortChange={setSort}
                            selectedIds={selectedIds}
                            onSelectionChange={setSelectedIds}
                            emptyState={<NewsEmptyState hasArticles={articles.length > 0} onReset={resetFilters} />}
                        />
                        {selectedIds.length > 0 && (
                            <BulkActionBar
                                count={selectedIds.length}
                                onClear={() => setSelectedIds([])}
                                actions={[
                                    { label: "Publish", icon: <Icon name="check" />, onClick: () => setSelectedIds([]) },
                                    { label: "Archive", icon: <Icon name="archive" />, onClick: () => setSelectedIds([]) },
                                ]}
                            />
                        )}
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
                    </div>
                </ScenarioContent>
            </ListLayout>
        </PageTypeShell>
    );
}
