import { type ColumnVisibilityState, functionalUpdate, type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

import { defaultPageSizeOptions } from "../../components/pagination/Pagination";

/** Where `useStoredTableSettings` keeps the settings of each table. */
export interface TableSettingsStore {
    /** Called on every render, so return a value from memory. */
    get(key: string): string | null;
    /** `null` removes the settings. */
    set(key: string, value: string | null): void;
    /** Call `onChange` whenever `get` would return another value, also after `set`. */
    subscribe(onChange: () => void): () => void;
}

export interface StoredTableSettingsOptions {
    /** The default column visibility, e.g. `{ updated: false }`. */
    columnVisibility?: ColumnVisibilityState;
    pageSize?: undefined;
    /** Where the settings are kept. By default, in `localStorage`. */
    store?: TableSettingsStore;
}

export interface StoredPagedTableSettingsOptions extends Omit<StoredTableSettingsOptions, "pageSize"> {
    /** The default page size. */
    pageSize: number;
    /** A stored page size that is not in this list is ignored. */
    pageSizeOptions?: number[];
    /** The index of the current page, starting at 0. The hook doesn't store it, so keep it in the app, e.g. in `useState` or the URL. */
    pageIndex: number;
    onPageIndexChange: (pageIndex: number) => void;
}

export interface StoredTableSettings {
    columnVisibility: ColumnVisibilityState;
    onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState>;
}

export interface StoredPagedTableSettings extends StoredTableSettings {
    pagination: PaginationState;
    onPaginationChange: OnChangeFn<PaginationState>;
}

type PaginationSettings = Pick<StoredPagedTableSettings, "pagination" | "onPaginationChange">;

interface UserSettings {
    pageSize?: number;
    columnVisibility?: ColumnVisibilityState;
}

const localStorageKeyPrefix = "@dextinity/ui/table:";
const valuesThatFailedToSave = new Map<string, string | null>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}

function notifyListeners() {
    for (const listener of listeners) {
        listener();
    }
}

function readStoredValue(key: string): string | null {
    if (valuesThatFailedToSave.has(key)) {
        return valuesThatFailedToSave.get(key) ?? null;
    }
    try {
        return localStorage.getItem(localStorageKeyPrefix + key);
    } catch {
        return null;
    }
}

function writeStoredValue(key: string, value: string | null) {
    try {
        if (value === null) {
            localStorage.removeItem(localStorageKeyPrefix + key);
        } else {
            localStorage.setItem(localStorageKeyPrefix + key, value);
        }
        valuesThatFailedToSave.delete(key);
    } catch {
        // `localStorage` throws when site data is blocked or the storage is full. The value then applies until a reload.
        valuesThatFailedToSave.set(key, value);
    }
    notifyListeners();
}

const localStorageTableSettingsStore: TableSettingsStore = { get: readStoredValue, set: writeStoredValue, subscribe };

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColumnVisibility(value: unknown): value is ColumnVisibilityState {
    return isRecord(value) && Object.values(value).every((visible) => typeof visible === "boolean");
}

function isPageSize(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function parseUserSettings(storedValue: string | null): UserSettings {
    try {
        const stored: unknown = JSON.parse(storedValue ?? "{}");
        if (!isRecord(stored)) {
            return {};
        }
        return {
            pageSize: isPageSize(stored.pageSize) ? stored.pageSize : undefined,
            columnVisibility: isColumnVisibility(stored.columnVisibility) ? stored.columnVisibility : undefined,
        };
    } catch {
        return {};
    }
}

function serializeUserSettings(settings: UserSettings): string | null {
    const json = JSON.stringify(settings);
    return json === "{}" ? null : json;
}

function readUserSettings(store: TableSettingsStore, key: string): UserSettings {
    return parseUserSettings(store.get(key));
}

function writeUserSettings(store: TableSettingsStore, key: string, settings: UserSettings) {
    store.set(key, serializeUserSettings(settings));
}

function mergeColumnVisibility(
    defaultColumnVisibility: ColumnVisibilityState | undefined,
    userColumnVisibility: ColumnVisibilityState | undefined,
): ColumnVisibilityState {
    return { ...defaultColumnVisibility, ...userColumnVisibility };
}

function columnVisibilityDifferentFromDefault(
    defaultColumnVisibility: ColumnVisibilityState | undefined,
    columnVisibility: ColumnVisibilityState,
): ColumnVisibilityState | undefined {
    const columnIds = new Set([...Object.keys(defaultColumnVisibility ?? {}), ...Object.keys(columnVisibility)]);
    const changedColumns = Array.from(columnIds, (id): [string, boolean] => [id, columnVisibility[id] ?? true]).filter(
        ([id, visible]) => visible !== (defaultColumnVisibility?.[id] ?? true),
    );
    return changedColumns.length > 0 ? Object.fromEntries(changedColumns) : undefined;
}

function getColumnVisibilitySettings(
    store: TableSettingsStore,
    key: string,
    userSettings: UserSettings,
    defaultColumnVisibility: ColumnVisibilityState | undefined,
): StoredTableSettings {
    return {
        columnVisibility: mergeColumnVisibility(defaultColumnVisibility, userSettings.columnVisibility),
        onColumnVisibilityChange: (updater) => {
            const latestSettings = readUserSettings(store, key);
            const columnVisibility = functionalUpdate(updater, mergeColumnVisibility(defaultColumnVisibility, latestSettings.columnVisibility));
            writeUserSettings(store, key, {
                ...latestSettings,
                columnVisibility: columnVisibilityDifferentFromDefault(defaultColumnVisibility, columnVisibility),
            });
        },
    };
}

function pageSizeOf(settings: UserSettings, options: StoredPagedTableSettingsOptions): number {
    const { pageSize: defaultPageSize, pageSizeOptions = defaultPageSizeOptions } = options;
    return settings.pageSize !== undefined && pageSizeOptions.includes(settings.pageSize) ? settings.pageSize : defaultPageSize;
}

function getPaginationSettings(
    store: TableSettingsStore,
    key: string,
    userSettings: UserSettings,
    options: StoredPagedTableSettingsOptions,
    onStoredPageSizeWrite: (storedPageSize: number | undefined) => void,
): PaginationSettings {
    const { pageSize: defaultPageSize, pageIndex, onPageIndexChange } = options;

    return {
        pagination: { pageIndex, pageSize: pageSizeOf(userSettings, options) },
        onPaginationChange: (updater) => {
            const latestSettings = readUserSettings(store, key);
            const pageSize = pageSizeOf(latestSettings, options);
            const next = functionalUpdate(updater, { pageIndex, pageSize });
            if (next.pageSize !== pageSize) {
                const storedPageSize = next.pageSize === defaultPageSize ? undefined : next.pageSize;
                onStoredPageSizeWrite(storedPageSize);
                writeUserSettings(store, key, { ...latestSettings, pageSize: storedPageSize });
            }
            if (next.pageIndex !== pageIndex) {
                onPageIndexChange(next.pageIndex);
            }
        },
    };
}

interface StoredPageSize {
    store: TableSettingsStore;
    key: string;
    pageSize: number | undefined;
}

function useFirstPageWhenStoredPageSizeChanges(
    store: TableSettingsStore,
    key: string,
    options: StoredTableSettingsOptions | StoredPagedTableSettingsOptions,
): (storedPageSize: number | undefined) => void {
    const lastStoredPageSize = useRef<StoredPageSize | undefined>(undefined);
    useEffect(() => {
        if (options.pageSize === undefined) {
            return;
        }
        const pageSize = readUserSettings(store, key).pageSize;
        const last = lastStoredPageSize.current;
        if (last !== undefined && last.store === store && last.key === key && last.pageSize !== pageSize && options.pageIndex !== 0) {
            options.onPageIndexChange(0);
        }
        lastStoredPageSize.current = { store, key, pageSize };
    });
    return (storedPageSize) => {
        lastStoredPageSize.current = { store, key, pageSize: storedPageSize };
    };
}

/**
 * Stores the page size and the column visibility of a table, by default in `localStorage`.
 * On the server and during hydration, it returns the defaults.
 *
 * @param storageKey A key that is unique in the app, e.g. `"jobAdsTable"`.
 */
export function useStoredTableSettings(storageKey: string, options: StoredPagedTableSettingsOptions): StoredPagedTableSettings;
export function useStoredTableSettings(storageKey: string, options?: StoredTableSettingsOptions): StoredTableSettings;
export function useStoredTableSettings(
    storageKey: string,
    options: StoredTableSettingsOptions | StoredPagedTableSettingsOptions = {},
): StoredTableSettings | StoredPagedTableSettings {
    const { store = localStorageTableSettingsStore } = options;
    const storedValue = useSyncExternalStore(
        useCallback((onChange: () => void) => store.subscribe(onChange), [store]),
        () => store.get(storageKey),
        () => null,
    );
    const onStoredPageSizeWrite = useFirstPageWhenStoredPageSizeChanges(store, storageKey, options);
    const userSettings = parseUserSettings(storedValue);
    const columnVisibilitySettings = getColumnVisibilitySettings(store, storageKey, userSettings, options.columnVisibility);

    if (options.pageSize === undefined) {
        return columnVisibilitySettings;
    }
    return { ...columnVisibilitySettings, ...getPaginationSettings(store, storageKey, userSettings, options, onStoredPageSizeWrite) };
}
