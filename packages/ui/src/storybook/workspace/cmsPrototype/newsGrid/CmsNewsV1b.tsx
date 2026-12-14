import { type ReactNode, useId, useState } from "react";

import { Avatar } from "../../../../components/avatar/Avatar";
import { BulkActionBar } from "../../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../../components/button/Button";
import { Chip } from "../../../../components/chip/Chip";
import { Drawer } from "../../../../components/drawer/Drawer";
import { FilterBar } from "../../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../../components/filterChip/FilterChip";
import { Icon } from "../../../../components/icon/Icon";
import { ListLayout } from "../../../../components/listLayout/ListLayout";
import { Menu } from "../../../../components/menu/Menu";
import { MenuRadioGroup } from "../../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../../components/menu/MenuRadioItem";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Pagination } from "../../../../components/pagination/Pagination";
import { StatusIndicator } from "../../../../components/statusIndicator/StatusIndicator";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { ScenarioContent } from "../../../scenario";
import { type ContentStatus, type NewsArticle, newsCategories } from "../cmsData";
import { MultiValueFilter, statusFilters } from "./CmsNewsV1";
import { defaultSort, type Sort, sortArticles } from "./newsColumns";
import { NewsDataGrid } from "./NewsDataGrid";
import { NewsEmptyState } from "./NewsEmptyState";
import styles from "./newsGrid.module.scss";
import { defaultColumnIds } from "./newsViews";
import { useNewsArticles } from "./useNewsArticles";

type StatusFilter = ContentStatus | "all";

interface NewsFilters {
    status: StatusFilter;
    categories: string[];
    authors: string[];
}

type FilterField = keyof NewsFilters;

const noFilters: NewsFilters = { status: "all", categories: [], authors: [] };

const sortOptions: { label: string; sort: Sort }[] = [
    { label: "Newest first", sort: { columnId: "date", direction: "descending" } },
    { label: "Oldest first", sort: { columnId: "date", direction: "ascending" } },
    { label: "Title A → Z", sort: { columnId: "title", direction: "ascending" } },
    { label: "Title Z → A", sort: { columnId: "title", direction: "descending" } },
];

/** Whether an article passes the filters, leaving out one field, so each field can count what picking one of its values would give. */
function matchesFilters(article: NewsArticle, filters: NewsFilters, except?: FilterField) {
    return (
        (except === "status" || filters.status === "all" || article.status === filters.status) &&
        (except === "categories" || filters.categories.length === 0 || filters.categories.includes(article.category)) &&
        (except === "authors" || filters.authors.length === 0 || filters.authors.includes(article.author))
    );
}

function countActive(filters: NewsFilters) {
    return (filters.status === "all" ? 0 : 1) + filters.categories.length + filters.authors.length;
}

function isSameSort(a: Sort | null, b: Sort | null) {
    const left = a ?? defaultSort;
    const right = b ?? defaultSort;
    return left.columnId === right.columnId && left.direction === right.direction;
}

function statusLabel(status: StatusFilter) {
    return statusFilters.find((filter) => filter.value === status)?.label ?? status;
}

/** The picked values as chips that each remove their value, so what filters the list stays visible where the filters are in a drawer. */
function AppliedFilters({ filters, onChange }: { filters: NewsFilters; onChange: (filters: NewsFilters) => void }) {
    return (
        <>
            {filters.status !== "all" && (
                <Chip
                    size="small"
                    startIcon={<StatusIndicator status={filters.status} decorative />}
                    onClear={() => onChange({ ...filters, status: "all" })}
                    clearLabel={`Remove status ${statusLabel(filters.status)}`}
                >
                    {statusLabel(filters.status)}
                </Chip>
            )}
            {filters.categories.map((category) => (
                <Chip
                    key={category}
                    size="small"
                    onClear={() => onChange({ ...filters, categories: filters.categories.filter((value) => value !== category) })}
                    clearLabel={`Remove category ${category}`}
                >
                    {category}
                </Chip>
            ))}
            {filters.authors.map((author) => (
                <Chip
                    key={author}
                    size="small"
                    startIcon={<Avatar name={author} size="small" />}
                    onClear={() => onChange({ ...filters, authors: filters.authors.filter((value) => value !== author) })}
                    clearLabel={`Remove author ${author}`}
                >
                    {author}
                </Chip>
            ))}
        </>
    );
}

/** A group of the filter drawer: its name, how many of its values are picked, and a button that clears just them. */
function FilterSection({
    title,
    summary,
    onClear,
    children,
}: {
    title: string;
    summary?: string;
    onClear?: () => void;
    children: (headingId: string) => ReactNode;
}) {
    const headingId = useId();
    return (
        <section className={styles.sheetSection} aria-labelledby={headingId}>
            <div className={styles.sheetSectionHeader}>
                <h3 id={headingId} className={styles.sheetSectionTitle}>
                    {title}
                    {summary && <span className={styles.sheetSectionSummary}>{summary}</span>}
                </h3>
                {onClear && (
                    <Button variant="text" size="small" onClick={onClear} aria-label={`Clear ${title.toLowerCase()}`}>
                        Clear
                    </Button>
                )}
            </div>
            {children(headingId)}
        </section>
    );
}

/**
 * The filters and the order on a phone. The picks are a draft until "Show … articles" applies them, so trying a value costs
 * nothing, and every value says how many articles picking it gives, so no pick ends in an empty list by surprise.
 */
function FilterSheet({
    open,
    onOpenChange,
    articles,
    filters,
    sort,
    onApply,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    articles: NewsArticle[];
    filters: NewsFilters;
    sort: Sort | null;
    onApply: (filters: NewsFilters, sort: Sort | null) => void;
}) {
    const [draft, setDraft] = useState(filters);
    const [draftSort, setDraftSort] = useState(sort);
    const [authorSearch, setAuthorSearch] = useState("");
    const authorOptions = [...new Set(articles.map((article) => article.author))].sort();
    const shownAuthors = authorOptions.filter((author) => author.toLowerCase().includes(authorSearch.toLowerCase()));

    const countWith = (field: FilterField, value: (article: NewsArticle) => boolean) =>
        articles.filter((article) => matchesFilters(article, draft, field) && value(article)).length;
    const resultCount = articles.filter((article) => matchesFilters(article, draft)).length;
    const changed = countActive(draft) > 0 || !isSameSort(draftSort, null);

    function toggle(field: "categories" | "authors", value: string) {
        setDraft((current) => ({
            ...current,
            [field]: current[field].includes(value) ? current[field].filter((item) => item !== value) : [...current[field], value],
        }));
    }

    return (
        <Drawer
            open={open}
            onOpenChange={(next) => {
                if (next) {
                    setDraft(filters);
                    setDraftSort(sort);
                    setAuthorSearch("");
                }
                onOpenChange(next);
            }}
            title="Filter and sort"
            className={styles.sheet}
            footer={
                <div className={styles.sheetFooter}>
                    <Button
                        variant="text"
                        disabled={!changed}
                        onClick={() => {
                            setDraft(noFilters);
                            setDraftSort(null);
                        }}
                    >
                        Reset all
                    </Button>
                    <Button
                        disabled={resultCount === 0}
                        onClick={() => {
                            onApply(draft, draftSort);
                            onOpenChange(false);
                        }}
                    >
                        {resultCount === 0 ? "No articles match" : resultCount === 1 ? "Show 1 article" : `Show ${resultCount} articles`}
                    </Button>
                </div>
            }
        >
            <FilterSection title="Sort by">
                {(headingId) => (
                    <div className={styles.sheetChoices} role="radiogroup" aria-labelledby={headingId}>
                        {sortOptions.map((option) => (
                            <FilterChip
                                key={option.label}
                                role="radio"
                                aria-checked={isSameSort(draftSort, option.sort)}
                                selected={isSameSort(draftSort, option.sort)}
                                onClick={() => setDraftSort(option.sort)}
                            >
                                {option.label}
                            </FilterChip>
                        ))}
                    </div>
                )}
            </FilterSection>
            <FilterSection title="Status" onClear={draft.status === "all" ? undefined : () => setDraft((current) => ({ ...current, status: "all" }))}>
                {(headingId) => (
                    <div className={styles.sheetChoices} role="radiogroup" aria-labelledby={headingId}>
                        {statusFilters.map((filter) => {
                            const count = countWith("status", (article) => filter.value === "all" || article.status === filter.value);
                            return (
                                <FilterChip
                                    key={filter.value}
                                    role="radio"
                                    aria-checked={draft.status === filter.value}
                                    selected={draft.status === filter.value}
                                    disabled={count === 0 && draft.status !== filter.value}
                                    count={count}
                                    startAdornment={filter.value === "all" ? undefined : <StatusIndicator status={filter.value} decorative />}
                                    onClick={() => setDraft((current) => ({ ...current, status: filter.value }))}
                                >
                                    {filter.label}
                                </FilterChip>
                            );
                        })}
                    </div>
                )}
            </FilterSection>
            <FilterSection
                title="Category"
                summary={draft.categories.length > 0 ? `${draft.categories.length} picked` : undefined}
                onClear={draft.categories.length > 0 ? () => setDraft((current) => ({ ...current, categories: [] })) : undefined}
            >
                {(headingId) => (
                    <div className={styles.sheetChoices} role="group" aria-labelledby={headingId}>
                        {newsCategories.map((category) => {
                            const picked = draft.categories.includes(category);
                            const count = countWith("categories", (article) => article.category === category);
                            return (
                                <FilterChip
                                    key={category}
                                    aria-pressed={picked}
                                    selected={picked}
                                    disabled={count === 0 && !picked}
                                    count={count}
                                    startAdornment={picked ? <Icon name="check" /> : undefined}
                                    onClick={() => toggle("categories", category)}
                                >
                                    {category}
                                </FilterChip>
                            );
                        })}
                    </div>
                )}
            </FilterSection>
            <FilterSection
                title="Author"
                summary={draft.authors.length > 0 ? `${draft.authors.length} picked` : undefined}
                onClear={draft.authors.length > 0 ? () => setDraft((current) => ({ ...current, authors: [] })) : undefined}
            >
                {(headingId) => (
                    <>
                        {authorOptions.length > 6 && (
                            <label className={styles.sheetSearch}>
                                <Icon name="search" />
                                <input
                                    type="search"
                                    placeholder="Find an author"
                                    value={authorSearch}
                                    onChange={(event) => setAuthorSearch(event.target.value)}
                                />
                            </label>
                        )}
                        <div className={styles.sheetChoices} role="group" aria-labelledby={headingId}>
                            {shownAuthors.map((author) => {
                                const picked = draft.authors.includes(author);
                                const count = countWith("authors", (article) => article.author === author);
                                return (
                                    <FilterChip
                                        key={author}
                                        aria-pressed={picked}
                                        selected={picked}
                                        disabled={count === 0 && !picked}
                                        count={count}
                                        startAdornment={<Avatar name={author} size="small" />}
                                        onClick={() => toggle("authors", author)}
                                    >
                                        {author}
                                    </FilterChip>
                                );
                            })}
                        </div>
                    </>
                )}
            </FilterSection>
        </Drawer>
    );
}

/**
 * News, variant 1b: like variant 1, but every filter is a chip with a menu, the status too, so the bar stays one short row. On a
 * phone a single chip opens the filters and the order in a drawer, and the picked values stay visible as chips below the search.
 */
export function CmsNewsV1b() {
    const { articles, scenario } = useNewsArticles();
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<NewsFilters>(noFilters);
    const [sort, setSort] = useState<Sort | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const searched = articles.filter((article) => article.title.toLowerCase().includes(search.toLowerCase()));
    const authorOptions = [...new Set(articles.map((article) => article.author))].sort();
    const results = sortArticles(
        searched.filter((article) => matchesFilters(article, filters)),
        sort,
    );
    const pageRows = results.slice((page - 1) * pageSize, page * pageSize);
    const activeCount = countActive(filters);

    function changeFilters(next: NewsFilters) {
        setFilters(next);
        setPage(1);
    }

    function resetFilters() {
        setSearch("");
        changeFilters(noFilters);
    }

    return (
        <PageTypeShell currentId="news-v1b">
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
                    <div className={styles.v1bToolbar}>
                        <FilterBar
                            searchValue={search}
                            onSearchChange={(value) => {
                                setSearch(value);
                                setPage(1);
                            }}
                            resultCount={results.length}
                        >
                            <span className={styles.filtersAsChips}>
                                <Menu
                                    open={statusMenuOpen}
                                    onOpenChange={setStatusMenuOpen}
                                    trigger={
                                        <FilterChip
                                            selected={filters.status !== "all"}
                                            hasMenu
                                            onClick={() => {}}
                                            aria-label={filters.status === "all" ? "Status" : `Status: ${statusLabel(filters.status)}`}
                                            startAdornment={
                                                filters.status === "all" ? undefined : <StatusIndicator status={filters.status} decorative />
                                            }
                                        >
                                            {filters.status === "all" ? "Status" : statusLabel(filters.status)}
                                        </FilterChip>
                                    }
                                >
                                    <MenuRadioGroup
                                        value={filters.status}
                                        onChange={(value) => changeFilters({ ...filters, status: value as StatusFilter })}
                                    >
                                        {statusFilters.map((filter) => (
                                            <MenuRadioItem
                                                key={filter.value}
                                                value={filter.value}
                                                label={`${filter.value === "all" ? "Any status" : filter.label} (${
                                                    searched.filter(
                                                        (article) =>
                                                            matchesFilters(article, filters, "status") &&
                                                            (filter.value === "all" || article.status === filter.value),
                                                    ).length
                                                })`}
                                                icon={filter.value === "all" ? undefined : <StatusIndicator status={filter.value} decorative />}
                                            />
                                        ))}
                                    </MenuRadioGroup>
                                </Menu>
                                <MultiValueFilter
                                    label="Category"
                                    options={newsCategories}
                                    values={filters.categories}
                                    onChange={(categories) => changeFilters({ ...filters, categories })}
                                />
                                <MultiValueFilter
                                    label="Author"
                                    options={authorOptions}
                                    values={filters.authors}
                                    onChange={(authors) => changeFilters({ ...filters, authors })}
                                />
                                {activeCount > 0 && (
                                    <Button variant="text" size="small" onClick={() => changeFilters(noFilters)}>
                                        Clear all
                                    </Button>
                                )}
                            </span>
                            <span className={styles.filtersInDrawer}>
                                <FilterChip
                                    selected={activeCount > 0}
                                    onClick={() => setSheetOpen(true)}
                                    count={activeCount > 0 ? activeCount : undefined}
                                    startAdornment={<Icon name="filter" />}
                                    aria-label={activeCount > 0 ? `Filter and sort, ${activeCount} filters on` : "Filter and sort"}
                                >
                                    Filter
                                </FilterChip>
                            </span>
                        </FilterBar>
                        {activeCount > 0 && (
                            <div className={styles.v1bApplied} role="group" aria-label="Filters on">
                                <AppliedFilters filters={filters} onChange={changeFilters} />
                            </div>
                        )}
                        <FilterSheet
                            open={sheetOpen}
                            onOpenChange={setSheetOpen}
                            articles={searched}
                            filters={filters}
                            sort={sort}
                            onApply={(nextFilters, nextSort) => {
                                changeFilters(nextFilters);
                                setSort(nextSort);
                            }}
                        />
                    </div>
                }
            >
                <ScenarioContent scenario={scenario}>
                    <div className={styles.grid}>
                        <NewsDataGrid
                            rows={pageRows}
                            columnIds={defaultColumnIds}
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
