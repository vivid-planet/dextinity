import { useState } from "react";

import { BulkActionBar } from "../../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../../components/button/Button";
import { CheckboxGroup } from "../../../../components/checkboxGroup/CheckboxGroup";
import { Drawer } from "../../../../components/drawer/Drawer";
import { Field } from "../../../../components/field/Field";
import { FilterBar } from "../../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../../components/filterChip/FilterChip";
import { Icon } from "../../../../components/icon/Icon";
import { ListLayout } from "../../../../components/listLayout/ListLayout";
import { Menu } from "../../../../components/menu/Menu";
import { MenuCheckboxItem } from "../../../../components/menu/MenuCheckboxItem";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Pagination } from "../../../../components/pagination/Pagination";
import { RadioGroup } from "../../../../components/radioGroup/RadioGroup";
import { StatusIndicator } from "../../../../components/statusIndicator/StatusIndicator";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { ScenarioContent } from "../../../scenario";
import { type ContentStatus, newsCategories } from "../cmsData";
import { type Sort, sortArticles } from "./newsColumns";
import { NewsDataGrid } from "./NewsDataGrid";
import { NewsEmptyState } from "./NewsEmptyState";
import styles from "./newsGrid.module.scss";
import { defaultColumnIds } from "./newsViews";
import { useNewsArticles } from "./useNewsArticles";

export const statusFilters: { value: ContentStatus | "all"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

/** Shows the picked values on the chip: the field's name while none is picked, up to two values, or the name and their number. */
function describePicked(label: string, values: string[]) {
    if (values.length === 0) {
        return label;
    }
    return values.length <= 2 ? values.join(", ") : `${label} · ${values.length}`;
}

/** A quick filter that opens a menu to pick one or more of many values, e.g. the categories, so they don't each take a chip. */
export function MultiValueFilter({
    label,
    options,
    values,
    onChange,
}: {
    label: string;
    options: string[];
    values: string[];
    onChange: (values: string[]) => void;
}) {
    const [open, setOpen] = useState(false);
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            trigger={
                <FilterChip
                    selected={values.length > 0}
                    hasMenu
                    onClick={() => {}}
                    aria-label={values.length > 0 ? `${label}: ${values.join(", ")}` : label}
                >
                    {describePicked(label, values)}
                </FilterChip>
            }
        >
            {options.map((option) => (
                <MenuCheckboxItem
                    key={option}
                    label={option}
                    checked={values.includes(option)}
                    onChange={(checked) => onChange(checked ? [...values, option] : values.filter((value) => value !== option))}
                />
            ))}
            {values.length > 0 && (
                <>
                    <MenuSeparator />
                    <MenuItem label={`Clear ${label.toLowerCase()}`} icon={<Icon name="close" />} onClick={() => onChange([])} />
                </>
            )}
        </Menu>
    );
}

/**
 * News, variant 1: a search and quick filters for the most common cuts, above a sortable table. The statuses are chips; fields
 * with many values, such as the category, are chips with a menu. Where they don't fit, e.g. on a phone, a single chip opens all
 * filters in a drawer.
 */
export function CmsNewsV1() {
    const { articles, scenario } = useNewsArticles();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<ContentStatus | "all">("all");
    const [categories, setCategories] = useState<string[]>([]);
    const [authors, setAuthors] = useState<string[]>([]);
    const authorOptions = [...new Set(articles.map((article) => article.author))].sort();
    const [sort, setSort] = useState<Sort | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const activeFilterCount = (status === "all" ? 0 : 1) + categories.length + authors.length;
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const matches = articles.filter(
        (article) =>
            article.title.toLowerCase().includes(search.toLowerCase()) &&
            (categories.length === 0 || categories.includes(article.category)) &&
            (authors.length === 0 || authors.includes(article.author)),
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
        setCategories([]);
        setAuthors([]);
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
                        <span className={styles.filtersAsChips}>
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
                            <span className={styles.filterDivider} aria-hidden />
                            <MultiValueFilter
                                label="Category"
                                options={newsCategories}
                                values={categories}
                                onChange={(values) => {
                                    setCategories(values);
                                    setPage(1);
                                }}
                            />
                            <MultiValueFilter
                                label="Author"
                                options={authorOptions}
                                values={authors}
                                onChange={(values) => {
                                    setAuthors(values);
                                    setPage(1);
                                }}
                            />
                        </span>
                        <span className={styles.filtersInDrawer}>
                            <FilterChip
                                selected={activeFilterCount > 0}
                                onClick={() => setFiltersOpen(true)}
                                count={activeFilterCount > 0 ? activeFilterCount : undefined}
                                startAdornment={<Icon name="filter" />}
                            >
                                Filters
                            </FilterChip>
                        </span>
                        <Drawer
                            open={filtersOpen}
                            onOpenChange={setFiltersOpen}
                            title="Filters"
                            footer={
                                <>
                                    <Button variant="outlined" onClick={resetFilters} disabled={activeFilterCount === 0}>
                                        Reset
                                    </Button>
                                    <Button onClick={() => setFiltersOpen(false)}>
                                        {results.length === 1 ? "Show 1 result" : `Show ${results.length} results`}
                                    </Button>
                                </>
                            }
                        >
                            <Field label="Status" layout="group">
                                <RadioGroup
                                    options={statusFilters.map((filter) => ({
                                        value: filter.value,
                                        label: `${filter.label} (${countFor(filter.value)})`,
                                    }))}
                                    value={status}
                                    onChange={(value) => {
                                        setStatus(value);
                                        setPage(1);
                                    }}
                                />
                            </Field>
                            <Field label="Category" layout="group">
                                <CheckboxGroup
                                    options={newsCategories.map((category) => ({ value: category, label: category }))}
                                    value={categories}
                                    onChange={(values) => {
                                        setCategories(values);
                                        setPage(1);
                                    }}
                                />
                            </Field>
                            <Field label="Author" layout="group">
                                <CheckboxGroup
                                    options={authorOptions.map((author) => ({ value: author, label: author }))}
                                    value={authors}
                                    onChange={(values) => {
                                        setAuthors(values);
                                        setPage(1);
                                    }}
                                />
                            </Field>
                        </Drawer>
                    </FilterBar>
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
