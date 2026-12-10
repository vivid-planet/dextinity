import { useState } from "react";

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
import { Tabs } from "../../../../components/tabs/Tabs";
import { ToastViewport } from "../../../../components/toast/ToastViewport";
import { useToasts } from "../../../../components/toast/useToasts";
import { PageTypeShell } from "../../../pageTypes/PageTypeShell";
import { ScenarioContent } from "../../../scenario";
import { FilterField } from "./FilterField";
import { sortArticles } from "./newsColumns";
import { NewsDataGrid } from "./NewsDataGrid";
import { NewsEmptyState } from "./NewsEmptyState";
import styles from "./newsGrid.module.scss";
import {
    currentUser,
    describeChanges,
    filterArticles,
    getViewState,
    initialTabIds,
    initialViews,
    isSameViewState,
    type NewsView,
    type ViewState,
    type ViewVisibility,
    visibilityLabels,
} from "./newsViews";
import { useNewsArticles } from "./useNewsArticles";
import { ViewsPanel, type ViewsPanelSection } from "./ViewsPanel";

let nextViewNumber = 1;

/**
 * News, variant 2: saved views as tabs, one field to search and filter, and a panel next to the table to manage the views and change
 * the columns and sorting of the one shown.
 */
export function CmsNewsV2() {
    const { articles, scenario } = useNewsArticles();
    const [views, setViews] = useState(initialViews);
    const [tabIds, setTabIds] = useState(initialTabIds);
    const [defaultViewId, setDefaultViewId] = useState("all");
    const [activeViewId, setActiveViewId] = useState("all");
    const activeView = views.find((view) => view.id === activeViewId) ?? views[0];
    const [current, setCurrent] = useState<ViewState>(() => getViewState(activeView));
    const [panelOpen, setPanelOpen] = useState(false);
    const [panelSection, setPanelSection] = useState<ViewsPanelSection>("views");
    const [savingAsNew, setSavingAsNew] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const { toasts, add: addToast, dismiss } = useToasts();
    const wide = useMediaQuery("(min-width: 1280px)");

    const saved = getViewState(activeView);
    const dirty = !isSameViewState(saved, current);
    const mine = activeView.owner === currentUser;
    const results = sortArticles(filterArticles(articles, current), current.sort);
    const pageRows = results.slice((page - 1) * pageSize, page * pageSize);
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

    const panel = (
        <ViewsPanel
            section={panelSection}
            onSectionChange={setPanelSection}
            views={views}
            tabIds={tabIds}
            defaultViewId={defaultViewId}
            activeView={activeView}
            current={current}
            onCurrentChange={changeCurrent}
            countFor={countFor}
            onSelect={selectView}
            onTogglePin={(viewId) => {
                const name = views.find((view) => view.id === viewId)?.name;
                const pinned = tabIds.includes(viewId);
                setTabIds(pinned ? tabIds.filter((id) => id !== viewId) : [...tabIds, viewId]);
                addToast({ message: pinned ? `“${name}” removed from the tabs` : `“${name}” added to the tabs`, color: "info" });
            }}
            onMoveTab={(viewId, delta) => {
                const index = tabIds.indexOf(viewId);
                const next = [...tabIds];
                next.splice(index, 1);
                next.splice(index + delta, 0, viewId);
                setTabIds(next);
            }}
            onUpdateView={updateView}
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
                    setPanelSection("current");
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
            onSetDefault={setDefaultViewId}
        />
    );

    return (
        <PageTypeShell currentId="news-v2">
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
                <div className={styles.workspace} data-panel={panelOpen && wide ? "" : undefined}>
                    <div className={styles.main}>
                        <div className={styles.viewBar}>
                            <Tabs
                                aria-label="Views"
                                className={styles.viewTabs}
                                value={activeView.id}
                                onChange={selectView}
                                items={shownTabs.map((view) => ({
                                    value: view.id,
                                    count: countFor(view),
                                    label: (
                                        <span className={styles.tabLabel}>
                                            {view.name}
                                            {view.id === activeView.id && dirty && (
                                                <span className={styles.changedDot} role="img" aria-label="changed" />
                                            )}
                                        </span>
                                    ),
                                }))}
                            />
                            <Button
                                variant={panelOpen ? "outlined" : "text"}
                                color="secondary"
                                size="small"
                                startIcon={<Icon name={panelOpen ? "sidebar-close" : "sidebar-open"} />}
                                aria-expanded={panelOpen}
                                onClick={() => setPanelOpen(!panelOpen)}
                            >
                                Views
                            </Button>
                        </div>
                        <FilterField
                            filters={current.filters}
                            onFiltersChange={(filters) => changeCurrent({ ...current, filters })}
                            search={current.search}
                            onSearchChange={(search) => changeCurrent({ ...current, search })}
                            resultCount={results.length}
                        />
                        {dirty &&
                            (savingAsNew ? (
                                <SaveAsNewForm
                                    initialName={mine ? `${activeView.name} (copy)` : ""}
                                    onCancel={() => setSavingAsNew(false)}
                                    onSave={saveAsNew}
                                />
                            ) : (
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
                                                addToast({ message: `View “${activeView.name}” saved` });
                                            }}
                                        >
                                            Save
                                        </Button>
                                    )}
                                    <Button variant={mine ? "text" : "contained"} size="small" onClick={() => setSavingAsNew(true)}>
                                        Save as new view
                                    </Button>
                                </div>
                            ))}
                        <ScenarioContent scenario={scenario}>
                            <div className={styles.grid}>
                                <NewsDataGrid
                                    rows={pageRows}
                                    columnIds={current.columnIds}
                                    sort={current.sort}
                                    onSortChange={(sort) => changeCurrent({ ...current, sort })}
                                    selectedIds={selectedIds}
                                    onSelectionChange={setSelectedIds}
                                    emptyState={<NewsEmptyState hasArticles={articles.length > 0} onReset={() => changeCurrent(saved)} />}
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
                    </div>
                    {wide && panelOpen && (
                        <aside className={styles.panel} aria-labelledby="news-views-title">
                            <div className={styles.panelHeader}>
                                <h2 id="news-views-title" className={styles.panelTitle}>
                                    Views
                                </h2>
                                <IconButton
                                    size="small"
                                    variant="text"
                                    color="secondary"
                                    aria-label="Close views"
                                    onClick={() => setPanelOpen(false)}
                                >
                                    <Icon name="close" />
                                </IconButton>
                            </div>
                            {panel}
                        </aside>
                    )}
                </div>
            </ListLayout>
            {!wide && (
                <Drawer open={panelOpen} onOpenChange={setPanelOpen} title="Views">
                    {panel}
                </Drawer>
            )}
            <ToastViewport toasts={toasts} onDismiss={dismiss} />
        </PageTypeShell>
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
