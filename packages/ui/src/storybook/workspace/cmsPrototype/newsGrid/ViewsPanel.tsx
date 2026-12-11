import { useState } from "react";

import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Input } from "../../../../components/input/Input";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuRadioGroup } from "../../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { MenuSubmenu } from "../../../../components/menu/MenuSubmenu";
import { Select } from "../../../../components/select/Select";
import { Tooltip } from "../../../../components/tooltip/Tooltip";
import { defaultSort, findColumn, type NewsColumnId, newsColumns } from "./newsColumns";
import { currentUser, type NewsView, type ViewState, type ViewVisibility, visibilityLabels } from "./newsViews";
import { useSortable } from "./useSortable";
import styles from "./ViewsPanel.module.scss";

export type ViewsPanelKind = "manager" | "editor";

export const viewsPanelTitles: Record<ViewsPanelKind, string> = { manager: "Edit views", editor: "Customize view" };

export interface ViewManagerProps {
    views: NewsView[];
    tabIds: string[];
    defaultViewId: string;
    activeView: NewsView;
    onSelect: (viewId: string) => void;
    onTogglePin: (viewId: string) => void;
    onReorderTabs: (tabIds: string[]) => void;
    onUpdateView: (viewId: string, patch: Partial<Pick<NewsView, "name" | "visibility">>) => void;
    onCustomize: (viewId: string) => void;
    onDuplicate: (viewId: string) => void;
    onDelete: (viewId: string) => void;
    onSetDefault: (viewId: string) => void;
}

export interface ViewEditorProps {
    activeView: NewsView;
    current: ViewState;
    onCurrentChange: (state: ViewState) => void;
}

const visibilityIcons = { private: "lock", team: "users", everyone: "globe" } as const;

/**
 * Organizes the views of the news: which are tabs and in which order, their names, and who sees them. The settings of the view shown
 * are in the `ViewEditor`.
 */
export function ViewManager(props: ViewManagerProps) {
    return (
        <div className={styles.root}>
            <ViewList {...props} />
        </div>
    );
}

/** The settings of the view shown: its columns and its sorting. Changes show in the table right away. */
export function ViewEditor(props: ViewEditorProps) {
    return (
        <div className={styles.root}>
            <CurrentView {...props} />
        </div>
    );
}

function ViewList({
    views,
    tabIds,
    defaultViewId,
    activeView,
    onSelect,
    onTogglePin,
    onReorderTabs,
    onUpdateView,
    onCustomize,
    onDuplicate,
    onDelete,
    onSetDefault,
}: ViewManagerProps) {
    const [query, setQuery] = useState("");
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const sortable = useSortable({
        ids: tabIds,
        onReorder: onReorderTabs,
        getLabel: (id) => views.find((view) => view.id === id)?.name ?? id,
    });
    const matches = views.filter((view) => view.name.toLowerCase().includes(query.trim().toLowerCase()));
    const tabs = tabIds.flatMap((id) => matches.filter((view) => view.id === id));
    const others = matches.filter((view) => !tabIds.includes(view.id));
    const groups = [
        { label: "Tabs", views: tabs, sortable: query.trim() === "" },
        { label: "More views", views: others, sortable: false },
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
                        <h3 className={styles.groupTitle}>{group.label}</h3>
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
                                        {renamingId === view.id ? (
                                            <RenameField
                                                name={view.name}
                                                onDone={(name) => {
                                                    if (name != null) {
                                                        onUpdateView(view.id, { name });
                                                    }
                                                    setRenamingId(null);
                                                }}
                                            />
                                        ) : (
                                            <button
                                                type="button"
                                                className={styles.viewButton}
                                                aria-current={view.id === activeView.id ? "true" : undefined}
                                                onClick={() => onSelect(view.id)}
                                            >
                                                <span className={styles.viewName}>{view.name}</span>
                                                {view.id === defaultViewId && <span className={styles.defaultMark}>Opens first</span>}
                                                <span className={styles.visuallyHidden}>, {describeOwner(view)}</span>
                                            </button>
                                        )}
                                        <OwnerMark view={view} />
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
                                            onRename={() => setRenamingId(view.id)}
                                            onVisibilityChange={(visibility) => onUpdateView(view.id, { visibility })}
                                            onCustomize={() => onCustomize(view.id)}
                                            onSetDefault={() => onSetDefault(view.id)}
                                            onDuplicate={() => onDuplicate(view.id)}
                                            onDelete={() => onDelete(view.id)}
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

function describeOwner(view: NewsView) {
    if (view.owner == null) {
        return "Predefined";
    }
    if (view.owner === currentUser) {
        return `Yours, seen by: ${visibilityLabels[view.visibility]}`;
    }
    return `Shared by ${view.owner} with: ${visibilityLabels[view.visibility]}`;
}

/** Only views of people show a mark: predefined views are the plain default, so the list stays quiet. */
function OwnerMark({ view }: { view: NewsView }) {
    if (view.owner == null) {
        return <span />;
    }
    return (
        <Tooltip content={describeOwner(view)}>
            <span className={styles.ownerMark} aria-hidden>
                <Icon name={view.owner === currentUser ? visibilityIcons[view.visibility] : "user"} />
                {view.owner !== currentUser && <span className={styles.ownerInitials}>{initials(view.owner)}</span>}
            </span>
        </Tooltip>
    );
}

function initials(name: string) {
    return name
        .split(" ")
        .map((part) => part[0])
        .join("");
}

function RenameField({ name, onDone }: { name: string; onDone: (name: string | null) => void }) {
    const [value, setValue] = useState(name);
    const submit = () => onDone(value.trim() === "" ? null : value.trim());
    return (
        <form
            className={styles.renameForm}
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <Input
                aria-label="Name of the view"
                value={value}
                autoFocus
                onChange={(event) => setValue(event.target.value)}
                onBlur={submit}
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        event.stopPropagation();
                        onDone(null);
                    }
                }}
            />
        </form>
    );
}

function ViewMenu({
    view,
    isDefault,
    onRename,
    onVisibilityChange,
    onCustomize,
    onSetDefault,
    onDuplicate,
    onDelete,
}: {
    view: NewsView;
    isDefault: boolean;
    onRename: () => void;
    onVisibilityChange: (visibility: ViewVisibility) => void;
    onCustomize: () => void;
    onSetDefault: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [sharingOpen, setSharingOpen] = useState(false);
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
            <MenuItem label={mine ? "Customize" : "Show settings"} icon={<Icon name="tune" />} onClick={onCustomize} />
            {mine && (
                <>
                    <MenuItem label="Rename" icon={<Icon name="edit" />} onClick={onRename} />
                    <MenuSubmenu label="Who sees it" icon={<Icon name="users" />} open={sharingOpen} onOpenChange={setSharingOpen}>
                        <MenuRadioGroup value={view.visibility} onChange={(value) => onVisibilityChange(value as ViewVisibility)}>
                            {(Object.keys(visibilityLabels) as ViewVisibility[]).map((value) => (
                                <MenuRadioItem
                                    key={value}
                                    value={value}
                                    label={visibilityLabels[value]}
                                    icon={<Icon name={visibilityIcons[value]} />}
                                />
                            ))}
                        </MenuRadioGroup>
                    </MenuSubmenu>
                </>
            )}
            <MenuItem
                label="Open first"
                icon={<Icon name="flag" />}
                disabled={isDefault}
                disabledReason="The news already open with this view."
                onClick={onSetDefault}
            />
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

function CurrentView({ activeView, current, onCurrentChange }: ViewEditorProps) {
    const mine = activeView.owner === currentUser;
    const { columnIds } = current;
    const sort = current.sort ?? defaultSort;
    const sortable = useSortable({
        ids: columnIds,
        onReorder: (ids) => onCurrentChange({ ...current, columnIds: ids }),
        getLabel: (id) => findColumn(id).label,
    });
    const hiddenColumns = newsColumns.filter((column) => !columnIds.includes(column.id));
    const ascending = sort.direction === "ascending";

    function setShown(columnId: NewsColumnId, shown: boolean) {
        onCurrentChange({ ...current, columnIds: shown ? [...columnIds, columnId] : columnIds.filter((id) => id !== columnId) });
    }

    return (
        <>
            {!mine && (
                <p className={styles.hint}>
                    {activeView.owner == null ? "Predefined" : `Shared by ${activeView.owner}`}. Save changes as your own view.
                </p>
            )}
            <div className={styles.groups}>
                <section className={styles.group} aria-labelledby="news-view-columns">
                    <h3 className={styles.groupTitle} id="news-view-columns">
                        Columns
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
                    </ul>
                    <span className={styles.visuallyHidden} aria-live="polite">
                        {sortable.announcement}
                    </span>
                </section>
                {hiddenColumns.length > 0 && (
                    <section className={styles.group} aria-labelledby="news-view-hidden-columns">
                        <h3 className={styles.groupTitle} id="news-view-hidden-columns">
                            Hidden
                        </h3>
                        <ul className={styles.viewList}>
                            {hiddenColumns.map((column) => (
                                <li key={column.id} className={styles.columnItem} data-hidden="">
                                    <span className={styles.handleSpace} />
                                    <span className={styles.columnName}>{column.label}</span>
                                    <ColumnToggle label={column.label} shown={false} onChange={setShown} id={column.id} />
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
                <section className={styles.group} aria-labelledby="news-view-sorting">
                    <h3 className={styles.groupTitle} id="news-view-sorting">
                        Sort by
                    </h3>
                    <div className={styles.sortFields}>
                        <Select<false, NewsColumnId>
                            name="sort"
                            aria-labelledby="news-view-sorting"
                            value={sort.columnId}
                            onChange={(columnId) => columnId != null && onCurrentChange({ ...current, sort: { ...sort, columnId } })}
                            options={newsColumns.map((column) => ({ value: column.id, label: column.label }))}
                        />
                        <Tooltip content={ascending ? "Ascending" : "Descending"}>
                            <IconButton
                                variant="outlined"
                                color="secondary"
                                aria-label={ascending ? "Ascending, switch to descending" : "Descending, switch to ascending"}
                                onClick={() => onCurrentChange({ ...current, sort: { ...sort, direction: ascending ? "descending" : "ascending" } })}
                            >
                                <Icon name={ascending ? "arrow-up" : "arrow-down"} />
                            </IconButton>
                        </Tooltip>
                    </div>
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
