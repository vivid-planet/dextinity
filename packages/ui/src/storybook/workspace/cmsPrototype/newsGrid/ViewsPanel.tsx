import { useState } from "react";

import { Field } from "../../../../components/field/Field";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Input } from "../../../../components/input/Input";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { RadioGroup } from "../../../../components/radioGroup/RadioGroup";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../../components/select/Select";
import { Switch } from "../../../../components/switch/Switch";
import { defaultSort, findColumn, type NewsColumnId, newsColumns, type SortDirection } from "./newsColumns";
import { currentUser, type NewsView, type ViewState, type ViewVisibility, visibilityLabels } from "./newsViews";
import { useSortable } from "./useSortable";
import styles from "./ViewsPanel.module.scss";

export type ViewsPanelSection = "views" | "current";

export interface ViewsPanelProps {
    section: ViewsPanelSection;
    onSectionChange: (section: ViewsPanelSection) => void;
    views: NewsView[];
    tabIds: string[];
    defaultViewId: string;
    activeView: NewsView;
    current: ViewState;
    onCurrentChange: (state: ViewState) => void;
    countFor: (view: NewsView) => number;
    onSelect: (viewId: string) => void;
    onTogglePin: (viewId: string) => void;
    onReorderTabs: (tabIds: string[]) => void;
    onUpdateView: (viewId: string, patch: Partial<Pick<NewsView, "name" | "visibility">>) => void;
    onDuplicate: (viewId: string) => void;
    onDelete: (viewId: string) => void;
    onSetDefault: (viewId: string) => void;
}

const visibilityIcons = { private: "lock", team: "users", everyone: "globe" } as const;

/**
 * The views of the news, and the settings of the one shown: which are tabs and in which order, who sees a view, its columns and
 * sorting. It sits next to the table, so changes show right away.
 */
export function ViewsPanel(props: ViewsPanelProps) {
    const { section, onSectionChange } = props;
    return (
        <div className={styles.root}>
            <SegmentedControl
                aria-label="Show"
                className={styles.sections}
                value={section}
                onChange={onSectionChange}
                options={[
                    { value: "views", label: "All views" },
                    { value: "current", label: "This view" },
                ]}
            />
            {section === "views" ? <ViewList {...props} /> : <CurrentView {...props} />}
        </div>
    );
}

function ViewList({
    views,
    tabIds,
    defaultViewId,
    activeView,
    countFor,
    onSelect,
    onTogglePin,
    onReorderTabs,
    onDuplicate,
    onDelete,
    onSetDefault,
    onSectionChange,
}: ViewsPanelProps) {
    const [query, setQuery] = useState("");
    const sortable = useSortable({
        ids: tabIds,
        onReorder: onReorderTabs,
        getLabel: (id) => views.find((view) => view.id === id)?.name ?? id,
    });
    const matches = views.filter((view) => view.name.toLowerCase().includes(query.trim().toLowerCase()));
    const tabs = tabIds.flatMap((id) => matches.filter((view) => view.id === id));
    const rest = matches.filter((view) => !tabIds.includes(view.id));
    const groups = [
        { label: "Tabs", views: tabs, sortable: query.trim() === "" },
        { label: "Predefined", views: rest.filter((view) => view.owner == null), sortable: false },
        { label: "Mine", views: rest.filter((view) => view.owner === currentUser), sortable: false },
        { label: "Shared with me", views: rest.filter((view) => view.owner != null && view.owner !== currentUser), sortable: false },
    ].filter((group) => group.views.length > 0);

    return (
        <>
            <Input
                aria-label="Search views"
                placeholder="Search views"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                startAdornment={<Icon name="search" />}
            />
            <div className={styles.groups}>
                {groups.map((group) => (
                    <section key={group.label} className={styles.group} aria-label={group.label}>
                        <h3 className={styles.groupTitle}>
                            {group.label} <span className={styles.groupCount}>{group.views.length}</span>
                        </h3>
                        <ul className={styles.viewList}>
                            {group.views.map((view) => {
                                const pinned = tabIds.includes(view.id);
                                return (
                                    <li
                                        key={view.id}
                                        className={styles.viewItem}
                                        data-active={view.id === activeView.id ? "" : undefined}
                                        {...(group.sortable ? sortable.getItemProps(view.id) : {})}
                                    >
                                        {group.sortable ? (
                                            <button type="button" className={styles.handle} {...sortable.getHandleProps(view.id)}>
                                                <Icon name="drag-indicator" />
                                            </button>
                                        ) : (
                                            <span className={styles.handleSpace} />
                                        )}
                                        <button
                                            type="button"
                                            className={styles.viewButton}
                                            aria-current={view.id === activeView.id ? "true" : undefined}
                                            onClick={() => onSelect(view.id)}
                                        >
                                            <span className={styles.viewName}>
                                                {view.name}
                                                {view.id === defaultViewId && <span className={styles.defaultMark}>Default</span>}
                                            </span>
                                            <span className={styles.viewMeta}>
                                                <Icon name={visibilityIcons[view.visibility]} />
                                                {view.owner == null
                                                    ? "Predefined"
                                                    : view.owner === currentUser
                                                      ? visibilityLabels[view.visibility]
                                                      : `${view.owner} · ${visibilityLabels[view.visibility]}`}
                                            </span>
                                        </button>
                                        <span className={styles.viewCount}>{countFor(view)}</span>
                                        <IconButton
                                            size="small"
                                            variant="text"
                                            color="secondary"
                                            aria-label={`Show “${view.name}” as a tab`}
                                            aria-pressed={pinned}
                                            className={styles.visibilityToggle}
                                            data-shown={pinned ? "" : undefined}
                                            onClick={() => onTogglePin(view.id)}
                                        >
                                            <Icon name={pinned ? "eye" : "eye-off"} />
                                        </IconButton>
                                        <ViewMenu
                                            view={view}
                                            isDefault={view.id === defaultViewId}
                                            onEdit={() => {
                                                onSelect(view.id);
                                                onSectionChange("current");
                                            }}
                                            onDuplicate={() => onDuplicate(view.id)}
                                            onDelete={() => onDelete(view.id)}
                                            onSetDefault={() => onSetDefault(view.id)}
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </div>
            <span className={styles.visuallyHidden} aria-live="polite">
                {sortable.announcement}
            </span>
            {groups.length === 0 && <p className={styles.hint}>No view is called “{query}”.</p>}
        </>
    );
}

function ViewMenu({
    view,
    isDefault,
    onEdit,
    onDuplicate,
    onDelete,
    onSetDefault,
}: {
    view: NewsView;
    isDefault: boolean;
    onEdit: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
    onSetDefault: () => void;
}) {
    const [open, setOpen] = useState(false);
    const mine = view.owner === currentUser;
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <IconButton size="small" variant="text" color="secondary" aria-label={`More for “${view.name}”`}>
                    <Icon name="more-horizontal" />
                </IconButton>
            }
        >
            <MenuItem label={mine ? "Edit" : "Show settings"} icon={<Icon name="tune" />} onClick={onEdit} />
            <MenuItem label={isDefault ? "Opens first" : "Open first"} icon={<Icon name="home" />} disabled={isDefault} onClick={onSetDefault} />
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={onDuplicate} />
            {mine && (
                <>
                    <MenuSeparator />
                    <MenuItem label="Delete" icon={<Icon name="trash" />} color="error" onClick={onDelete} />
                </>
            )}
        </Menu>
    );
}

function CurrentView({ activeView, current, onCurrentChange, onUpdateView, defaultViewId, onSetDefault }: ViewsPanelProps) {
    const mine = activeView.owner === currentUser;
    const { columnIds } = current;
    const sort = current.sort ?? defaultSort;
    const sortable = useSortable({
        ids: columnIds,
        onReorder: (ids) => onCurrentChange({ ...current, columnIds: ids }),
        getLabel: (id) => findColumn(id).label,
    });
    const hiddenColumns = newsColumns.filter((column) => !columnIds.includes(column.id));

    function setShown(columnId: NewsColumnId, shown: boolean) {
        onCurrentChange({ ...current, columnIds: shown ? [...columnIds, columnId] : columnIds.filter((id) => id !== columnId) });
    }

    return (
        <>
            {mine ? (
                <>
                    <Field label="Name">
                        <Input value={activeView.name} onChange={(event) => onUpdateView(activeView.id, { name: event.target.value })} />
                    </Field>
                    <Field label="Who sees it" layout="group">
                        <RadioGroup<ViewVisibility>
                            value={activeView.visibility}
                            onChange={(visibility) => onUpdateView(activeView.id, { visibility })}
                            options={(Object.keys(visibilityLabels) as ViewVisibility[]).map((value) => ({ value, label: visibilityLabels[value] }))}
                        />
                    </Field>
                </>
            ) : (
                <p className={styles.notice}>
                    <Icon name={activeView.owner == null ? "lock" : "users"} />
                    <span>
                        <strong>{activeView.name}</strong> is {activeView.owner == null ? "predefined" : `shared by ${activeView.owner}`}. Change it
                        here to try something out, then save your own copy.
                    </span>
                </p>
            )}
            <Switch
                checked={defaultViewId === activeView.id}
                disabled={defaultViewId === activeView.id}
                onChange={() => onSetDefault(activeView.id)}
                description="The news open with this view."
            >
                Open first
            </Switch>
            <div className={styles.groups}>
                <section className={styles.group} aria-labelledby="news-view-sorting">
                    <h3 className={styles.groupTitle} id="news-view-sorting">
                        Sorting
                    </h3>
                    <div className={styles.sortFields}>
                        <Select<false, NewsColumnId>
                            name="sort"
                            aria-label="Sort by"
                            value={sort.columnId}
                            onChange={(columnId) => columnId != null && onCurrentChange({ ...current, sort: { ...sort, columnId } })}
                            options={newsColumns.map((column) => ({ value: column.id, label: column.label }))}
                        />
                        <SegmentedControl<SortDirection>
                            aria-label="Direction"
                            value={sort.direction}
                            onChange={(direction) => onCurrentChange({ ...current, sort: { ...sort, direction } })}
                            options={[
                                { value: "ascending", label: "Ascending", icon: <Icon name="arrow-up" /> },
                                { value: "descending", label: "Descending", icon: <Icon name="arrow-down" /> },
                            ]}
                        />
                    </div>
                    <p className={styles.hint}>Or click a column title: up, down, off.</p>
                </section>
                <section className={styles.group} aria-labelledby="news-view-columns">
                    <h3 className={styles.groupTitle} id="news-view-columns">
                        Columns <span className={styles.groupCount}>{`${columnIds.length} of ${newsColumns.length} shown`}</span>
                    </h3>
                    <ul className={styles.viewList}>
                        {columnIds.map((columnId) => {
                            const column = findColumn(columnId);
                            return (
                                <li key={column.id} className={styles.columnItem} {...sortable.getItemProps(column.id)}>
                                    <button type="button" className={styles.handle} {...sortable.getHandleProps(column.id)}>
                                        <Icon name="drag-indicator" />
                                    </button>
                                    <span className={styles.columnName}>{column.label}</span>
                                    <ColumnToggle label={column.label} shown disabled={columnIds.length === 1} onChange={setShown} id={column.id} />
                                </li>
                            );
                        })}
                        {hiddenColumns.map((column) => (
                            <li key={column.id} className={styles.columnItem} data-hidden="">
                                <span className={styles.handleSpace} />
                                <span className={styles.columnName}>{column.label}</span>
                                <ColumnToggle label={column.label} shown={false} onChange={setShown} id={column.id} />
                            </li>
                        ))}
                    </ul>
                    <span className={styles.visuallyHidden} aria-live="polite">
                        {sortable.announcement}
                    </span>
                </section>
            </div>
        </>
    );
}

function ColumnToggle({
    id,
    label,
    shown,
    disabled,
    onChange,
}: {
    id: NewsColumnId;
    label: string;
    shown: boolean;
    disabled?: boolean;
    onChange: (id: NewsColumnId, shown: boolean) => void;
}) {
    return (
        <IconButton
            size="small"
            variant="text"
            color="secondary"
            aria-label={`Show ${label}`}
            aria-pressed={shown}
            disabled={disabled}
            className={styles.visibilityToggle}
            data-shown={shown ? "" : undefined}
            onClick={() => onChange(id, !shown)}
        >
            <Icon name={shown ? "eye" : "eye-off"} />
        </IconButton>
    );
}
