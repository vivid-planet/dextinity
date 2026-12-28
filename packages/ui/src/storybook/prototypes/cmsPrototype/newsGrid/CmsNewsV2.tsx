import { useEffect, useLayoutEffect, useState } from "react";

import { useMediaQuery } from "../../../../components/appShell/useMediaQuery";
import { BulkActionBar } from "../../../../components/bulkActionBar/BulkActionBar";
import { Button } from "../../../../components/button/Button";
import { Drawer } from "../../../../components/drawer/Drawer";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Input } from "../../../../components/input/Input";
import { ListLayout } from "../../../../components/listLayout/ListLayout";
import { PageHeader } from "../../../../components/pageHeader/PageHeader";
import { Pagination } from "../../../../components/pagination/Pagination";
import { Select } from "../../../../components/select/Select";
import { ToastViewport } from "../../../../components/toast/ToastViewport";
import { useToasts } from "../../../../components/toast/useToasts";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { ScenarioContent } from "../../../scenario";
import type { ContentStatus } from "../cmsData";
import { opensDirectly, reportState, task } from "../../../../../user-test/bridge";
import { ArticlePeek } from "./ArticlePeek";
import { FilterField } from "./FilterField";
import { type NewsColumnId, sortArticles } from "./newsColumns";
import { NewsDataGrid } from "./NewsDataGrid";
import { NewsEmptyState } from "./NewsEmptyState";
import styles from "./newsGrid.module.scss";
import { NewsTable, useNewsTable } from "./NewsTable";
import {
    currentUser,
    describeChanges,
    filterArticles,
    type FilterFieldId,
    getSorts,
    getViewState,
    initialTabIds,
    initialViews,
    isSameViewState,
    type NewsView,
    type ViewState,
    type ViewVisibility,
    visibilityLabels,
    withSorts,
} from "./newsViews";
import { SortMenu } from "./SortMenu";
import { useNewsArticles } from "./useNewsArticles";
import { ViewChips } from "./ViewChips";
import { ViewEditor, ViewManager, type ViewsPanelKind, viewsPanelTitles } from "./ViewsPanel";
import { ViewTabs } from "./ViewTabs";

let nextViewNumber = 1;

const listColumnIds: NewsColumnId[] = ["title", "status"];

/**
 * News, variant 2: saved views as tabs, one field to search and filter, and a panel next to the table to manage the views and change
 * the columns of the one shown.
 */
export function CmsNewsV2() {
    return <NewsWithViews pageId="news-v2" viewSwitcher="tabs" />;
}

/** News, variant 3: like variant 2, but the views are filter chips as in variant 1, without the line of the tabs. */
export function CmsNewsV3() {
    return <NewsWithViews pageId="news-v3" viewSwitcher="chips" />;
}

/**
 * News, variant 4: everything happens at the data. The columns are arranged in the table's header, a cell filters by its value, a
 * row opens the article in a preview to step through the news, and a changed view is saved right in the bar of the views.
 */
export function CmsNewsV4() {
    return <NewsWithViews pageId="news-v4" viewSwitcher="direct" />;
}

// The list stays as it was while the user is on the detail page of an article
const keptValues = new Map<string, unknown>();

function useKeptState<Value>(key: string, initialValue: Value | (() => Value)) {
    const [value, setValue] = useState<Value>(() =>
        keptValues.has(key) ? (keptValues.get(key) as Value) : initialValue instanceof Function ? initialValue() : initialValue,
    );
    useLayoutEffect(() => {
        keptValues.set(key, value);
    }, [key, value]);
    return [value, setValue] as const;
}

/** Scrolls back to where the user left the list. */
function useKeptScrollPosition(key: string) {
    useLayoutEffect(() => {
        const top = keptValues.get(key) as number | undefined;
        // The prototype scrolls every new page to its top first
        const timeout = window.setTimeout(() => top != null && window.scrollTo(0, top), 50);
        return () => {
            window.clearTimeout(timeout);
            keptValues.set(key, window.scrollY);
        };
    }, [key]);
}

type PanelKind = ViewsPanelKind | "article";

const panelTitles: Record<PanelKind, string> = { ...viewsPanelTitles, article: "Article" };

function NewsWithViews({ pageId, viewSwitcher }: { pageId: "news-v2" | "news-v3" | "news-v4"; viewSwitcher: "tabs" | "chips" | "direct" }) {
    const direct = viewSwitcher === "direct";
    const { articles: scenarioArticles, scenario } = useNewsArticles();
    const [statusChanges, setStatusChanges] = useKeptState<Record<string, ContentStatus>>(`${pageId}/statusChanges`, {});
    const articles = scenarioArticles.map((article) => ({ ...article, status: statusChanges[article.id] ?? article.status }));
    const [openArticleId, setOpenArticleId] = useKeptState<string | null>(`${pageId}/openArticleId`, null);
    const [views, setViews] = useKeptState(`${pageId}/views`, initialViews);
    const [tabIds, setTabIds] = useKeptState(`${pageId}/tabIds`, initialTabIds);
    const [defaultViewId, setDefaultViewId] = useKeptState(`${pageId}/defaultViewId`, "all");
    const [activeViewId, setActiveViewId] = useKeptState(`${pageId}/activeViewId`, "all");
    const activeView = views.find((view) => view.id === activeViewId) ?? views[0];
    const [current, setCurrent] = useKeptState<ViewState>(`${pageId}/current`, () => ({ ...getViewState(activeView), ...task?.start }));
    const [panel, setPanel] = useKeptState<PanelKind | null>(`${pageId}/panel`, null);
    const [savingAsNew, setSavingAsNew] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [page, setPage] = useKeptState(`${pageId}/page`, 1);
    const [pageSize, setPageSize] = useKeptState(`${pageId}/pageSize`, 50);
    useKeptScrollPosition(`${pageId}/scroll`);
    const { toasts, add: addToast, dismiss } = useToasts();
    const wide = useMediaQuery("(min-width: 1280px)");
    const labelledPanelButtons = useMediaQuery("(min-width: 768px)");
    // Beside the preview, which shows the other values of the article, the table narrows to a list to pick from
    const listBesidePreview = direct && wide && panel === "article";

    useEffect(() => {
        reportState({ articles: scenarioArticles, current, views, openArticleId, statusChanges });
    });

    const saved = getViewState(activeView);
    const dirty = !isSameViewState(saved, current);
    const mine = activeView.owner === currentUser;
    const results = sortArticles(filterArticles(articles, current), current.sort, current.thenBy);
    const pageRows = results.slice((page - 1) * pageSize, page * pageSize);
    const newsTable = useNewsTable({
        rows: pageRows,
        total: results.length,
        view: current,
        columnIdsOverride: listBesidePreview ? listColumnIds : undefined,
        onViewChange: changeCurrent,
        pagination: { pageIndex: page - 1, pageSize },
        onPaginationChange: (pagination) => {
            setPage(pagination.pageIndex + 1);
            setPageSize(pagination.pageSize);
        },
        selectedIds,
        onSelectionChange: setSelectedIds,
    });
    const emptyState = <NewsEmptyState hasArticles={articles.length > 0} onReset={() => changeCurrent(saved)} />;
    const countFor = (view: NewsView) => filterArticles(articles, view).length;

    function changeCurrent(state: ViewState) {
        setCurrent(state);
        setPage(1);
    }

    function selectView(viewId: string) {
        const view = views.find((candidate) => candidate.id === viewId);
        if (view == null) {
            return;
        }
        setActiveViewId(viewId);
        setCurrent(getViewState(view));
        setSavingAsNew(false);
        setPage(1);
    }

    function updateView(viewId: string, patch: Partial<NewsView>) {
        setViews((current) => current.map((view) => (view.id === viewId ? { ...view, ...patch } : view)));
    }

    function saveAsNew(name: string, visibility: ViewVisibility) {
        const view: NewsView = { ...current, id: `view-${nextViewNumber++}`, name, owner: currentUser, visibility };
        setViews((existing) => [...existing, view]);
        setTabIds((existing) => [...existing, view.id]);
        setActiveViewId(view.id);
        setSavingAsNew(false);
        addToast({ message: `View “${name}” saved and added to the tabs` });
    }

    const tabViews = tabIds.flatMap((id) => views.filter((view) => view.id === id));
    const shownTabs = tabIds.includes(activeView.id) ? tabViews : [...tabViews, activeView];

    function togglePanel(kind: ViewsPanelKind) {
        setPanel(panel === kind ? null : kind);
    }

    const openArticleIndex = panel === "article" ? results.findIndex((article) => article.id === openArticleId) : -1;

    function openArticle(articleId: string) {
        if (panel === "article" && openArticleId === articleId) {
            setPanel(null);
            return;
        }
        setOpenArticleId(articleId);
        setPanel("article");
    }

    function stepArticle(delta: -1 | 1) {
        const next = results[openArticleIndex + delta];
        if (openArticleIndex === -1 || next == null) {
            return;
        }
        setOpenArticleId(next.id);
        setPage(Math.floor((openArticleIndex + delta) / pageSize) + 1);
    }

    function filterByValue(fieldId: FilterFieldId, value: string) {
        const others = current.filters.filter((condition) => condition.fieldId !== fieldId);
        changeCurrent({ ...current, filters: [...others, { fieldId, values: [value] }] });
    }

    function changeSelected(status: ContentStatus) {
        setStatusChanges((existing) => ({ ...existing, ...Object.fromEntries(selectedIds.map((id) => [id, status])) }));
        addToast({ message: `${selectedIds.length} ${selectedIds.length === 1 ? "article" : "articles"} ${status}` });
        setSelectedIds([]);
    }

    function saveChanges() {
        updateView(activeView.id, current);
        addToast({ message: `View “${activeView.name}” updated` });
    }

    const panelContent =
        panel === "article" ? (
            openArticleIndex === -1 ? (
                <p className={styles.panelHint}>The article isn't in the list anymore.</p>
            ) : (
                <ArticlePeek
                    article={results[openArticleIndex]}
                    index={openArticleIndex}
                    total={results.length}
                    onStep={stepArticle}
                    onPublishToggle={(article) => {
                        const status = article.status === "published" ? "unpublished" : "published";
                        setStatusChanges((existing) => ({ ...existing, [article.id]: status }));
                        addToast({ message: `“${article.title}” ${status}` });
                    }}
                />
            )
        ) : panel === "manager" ? (
            <ViewManager
                views={views}
                tabIds={tabIds}
                defaultViewId={defaultViewId}
                activeView={activeView}
                onSelect={selectView}
                onTogglePin={(viewId) => {
                    const name = views.find((view) => view.id === viewId)?.name;
                    const pinned = tabIds.includes(viewId);
                    setTabIds(pinned ? tabIds.filter((id) => id !== viewId) : [...tabIds, viewId]);
                    addToast({ message: pinned ? `“${name}” removed from the tabs` : `“${name}” added to the tabs`, color: "info" });
                }}
                onReorderTabs={setTabIds}
                onSetDefault={(viewId) => {
                    setDefaultViewId(viewId);
                    addToast({ message: `The news now open with “${views.find((view) => view.id === viewId)?.name}”`, color: "info" });
                }}
                onUpdateView={updateView}
                onCustomize={(viewId) => {
                    selectView(viewId);
                    setPanel("editor");
                }}
                onDuplicate={(viewId) => {
                    const original = views.find((view) => view.id === viewId);
                    if (original != null) {
                        const copy: NewsView = {
                            ...original,
                            id: `view-${nextViewNumber++}`,
                            name: `${original.name} (copy)`,
                            owner: currentUser,
                            visibility: "private",
                        };
                        setViews((existing) => [...existing, copy]);
                        setActiveViewId(copy.id);
                        setCurrent(getViewState(copy));
                        addToast({ message: `“${copy.name}” created` });
                    }
                }}
                onDelete={(viewId) => {
                    const name = views.find((view) => view.id === viewId)?.name;
                    setViews(views.filter((view) => view.id !== viewId));
                    setTabIds(tabIds.filter((id) => id !== viewId));
                    if (viewId === activeViewId) {
                        selectView(defaultViewId === viewId ? "all" : defaultViewId);
                    }
                    if (viewId === defaultViewId) {
                        setDefaultViewId("all");
                    }
                    addToast({ message: `View “${name}” deleted` });
                }}
            />
        ) : (
            <ViewEditor activeView={activeView} current={current} onCurrentChange={changeCurrent} />
        );

    const panelButtons = (
        <div className={styles.panelButtons}>
            <PanelButton
                kind="manager"
                icon="layers"
                open={panel === "manager"}
                showLabel={labelledPanelButtons}
                onClick={() => togglePanel("manager")}
            />
            {!direct && (
                <PanelButton
                    kind="editor"
                    icon="tune"
                    open={panel === "editor"}
                    showLabel={labelledPanelButtons}
                    onClick={() => togglePanel("editor")}
                />
            )}
        </div>
    );

    return (
        <PageTypeShell currentId={pageId}>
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
            >
                <div className={styles.workspace} data-panel={panel != null && wide ? "" : undefined}>
                    <div className={styles.main}>
                        <div className={styles.viewBar} data-switcher={viewSwitcher}>
                            {viewSwitcher === "tabs" ? (
                                <ViewTabs
                                    views={shownTabs}
                                    activeViewId={activeView.id}
                                    onSelect={selectView}
                                    countFor={countFor}
                                    changed={dirty}
                                    onShowAllViews={() => setPanel("manager")}
                                />
                            ) : (
                                <ViewChips
                                    views={shownTabs}
                                    activeViewId={activeView.id}
                                    onSelect={selectView}
                                    countFor={countFor}
                                    changed={dirty}
                                    onShowAllViews={() => setPanel("manager")}
                                />
                            )}
                            {direct && dirty && !savingAsNew && (
                                <div className={styles.inlineChanges} role="status">
                                    <span className={styles.inlineChangesText}>
                                        Changed {describeChanges(saved, current)} of {activeView.name}
                                    </span>
                                    <Button variant="text" color="secondary" size="small" onClick={() => changeCurrent(saved)}>
                                        Reset
                                    </Button>
                                    {mine && (
                                        <Button variant="outlined" color="secondary" size="small" onClick={saveChanges}>
                                            Update
                                        </Button>
                                    )}
                                    <Button variant={mine ? "text" : "contained"} size="small" onClick={() => setSavingAsNew(true)}>
                                        Save as new view
                                    </Button>
                                </div>
                            )}
                            {panelButtons}
                        </div>
                        <FilterField
                            filters={current.filters}
                            onFiltersChange={(filters) => changeCurrent({ ...current, filters })}
                            search={current.search}
                            onSearchChange={(search) => changeCurrent({ ...current, search })}
                            endActions={<SortMenu sorts={getSorts(current)} onSortsChange={(sorts) => changeCurrent(withSorts(current, sorts))} />}
                        />
                        <span className={styles.visuallyHidden} role="status">
                            {results.length === 1 ? "1 result" : `${results.length} results`}
                        </span>
                        {dirty &&
                            (savingAsNew ? (
                                <SaveAsNewForm
                                    initialName={mine ? `${activeView.name} (copy)` : ""}
                                    onCancel={() => setSavingAsNew(false)}
                                    onSave={saveAsNew}
                                />
                            ) : direct ? null : (
                                <div className={styles.changesBar} role="status">
                                    <span className={styles.changedDot} aria-hidden />
                                    <span className={styles.changesText}>
                                        Changed {describeChanges(saved, current)} of <strong>{activeView.name}</strong>
                                    </span>
                                    <Button variant="text" color="secondary" size="small" onClick={() => changeCurrent(saved)}>
                                        Reset
                                    </Button>
                                    {mine && (
                                        <Button
                                            variant="outlined"
                                            color="secondary"
                                            size="small"
                                            onClick={() => {
                                                updateView(activeView.id, current);
                                                addToast({ message: `View “${activeView.name}” updated` });
                                            }}
                                        >
                                            Update
                                        </Button>
                                    )}
                                    <Button variant={mine ? "text" : "contained"} size="small" onClick={() => setSavingAsNew(true)}>
                                        Save as new view
                                    </Button>
                                </div>
                            ))}
                        <ScenarioContent scenario={scenario}>
                            <div className={styles.grid}>
                                {direct ? (
                                    <NewsTable
                                        table={newsTable}
                                        view={current}
                                        onViewChange={changeCurrent}
                                        arrangeable={!listBesidePreview}
                                        emptyState={emptyState}
                                        openRowId={panel === "article" ? (openArticleId ?? undefined) : undefined}
                                        onOpenRow={opensDirectly ? undefined : openArticle}
                                        onFilterByValue={filterByValue}
                                    />
                                ) : (
                                    <NewsDataGrid
                                        rows={pageRows}
                                        columnIds={current.columnIds}
                                        sort={current.sort}
                                        onSortChange={(sort) => changeCurrent(withSorts(current, sort != null ? [sort] : []))}
                                        selectedIds={selectedIds}
                                        onSelectionChange={setSelectedIds}
                                        emptyState={emptyState}
                                    />
                                )}
                                {selectedIds.length > 0 && (
                                    <BulkActionBar
                                        count={selectedIds.length}
                                        onClear={() => setSelectedIds([])}
                                        actions={[
                                            { label: "Publish", icon: <Icon name="check" />, onClick: () => changeSelected("published") },
                                            { label: "Archive", icon: <Icon name="archive" />, onClick: () => changeSelected("archived") },
                                        ]}
                                    />
                                )}
                                {!direct && (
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
                        </ScenarioContent>
                    </div>
                    {wide && panel != null && (
                        <aside className={styles.panel} aria-labelledby="news-views-title">
                            <div className={styles.panelHeader}>
                                <h2 id="news-views-title" className={styles.panelTitle}>
                                    {panelTitles[panel]}
                                </h2>
                                <IconButton size="small" variant="text" color="secondary" aria-label="Close" onClick={() => setPanel(null)}>
                                    <Icon name="close" />
                                </IconButton>
                            </div>
                            {panelContent}
                        </aside>
                    )}
                </div>
            </ListLayout>
            {!wide && (
                <Drawer open={panel != null} onOpenChange={(open) => !open && setPanel(null)} title={panelTitles[panel ?? "manager"]}>
                    {panelContent}
                </Drawer>
            )}
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
    );
}

function PanelButton({
    kind,
    icon,
    open,
    showLabel,
    onClick,
}: {
    kind: ViewsPanelKind;
    icon: "layers" | "tune";
    open: boolean;
    showLabel: boolean;
    onClick: () => void;
}) {
    const label = viewsPanelTitles[kind];
    return showLabel ? (
        <Button
            variant={open ? "outlined" : "text"}
            color="secondary"
            size="small"
            startIcon={<Icon name={icon} />}
            aria-pressed={open}
            onClick={onClick}
        >
            {label}
        </Button>
    ) : (
        <Tooltip content={label}>
            <IconButton variant={open ? "outlined" : "text"} color="secondary" size="small" aria-label={label} aria-pressed={open} onClick={onClick}>
                <Icon name={icon} />
            </IconButton>
        </Tooltip>
    );
}

function SaveAsNewForm({
    initialName,
    onCancel,
    onSave,
}: {
    initialName: string;
    onCancel: () => void;
    onSave: (name: string, visibility: ViewVisibility) => void;
}) {
    const [name, setName] = useState(initialName);
    const [visibility, setVisibility] = useState<ViewVisibility>("private");
    return (
        <form
            className={styles.changesBar}
            aria-label="Save as new view"
            onSubmit={(event) => {
                event.preventDefault();
                if (name.trim() !== "") {
                    onSave(name.trim(), visibility);
                }
            }}
        >
            <Input
                aria-label="Name of the view"
                placeholder="Name of the view"
                value={name}
                autoFocus
                onChange={(event) => setName(event.target.value)}
                className={styles.nameInput}
            />
            <Select<false, ViewVisibility>
                name="visibility"
                aria-label="Who sees it"
                value={visibility}
                onChange={(value) => value != null && setVisibility(value)}
                options={(Object.keys(visibilityLabels) as ViewVisibility[]).map((value) => ({ value, label: visibilityLabels[value] }))}
            />
            <Button variant="text" color="secondary" size="small" onClick={onCancel}>
                Cancel
            </Button>
            <Button type="submit" size="small" disabled={name.trim() === ""}>
                Save view
            </Button>
        </form>
    );
}
