import { type ColumnVisibilityState, functionalUpdate, type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useSyncExternalStore } from "react";

import { defaultPageSizeOptions } from "../../components/pagination/Pagination";

export interface StoredTableSettingsOptions {
    /** The default column visibility, e.g. `{ updated: false }`. */
    columnVisibility?: ColumnVisibilityState;
    pageSize?: undefined;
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
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStoredValue(key: string, value: string | null) {
    try {
        if (value === null) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, value);
        }
        valuesThatFailedToSave.delete(key);
    } catch {
        // `localStorage` throws when site data is blocked or the storage is full. The value then applies until a reload.
        valuesThatFailedToSave.set(key, value);
    }
    notifyListeners();
}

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

function readUserSettings(key: string): UserSettings {
    return parseUserSettings(readStoredValue(key));
}

function writeUserSettings(key: string, settings: UserSettings) {
    writeStoredValue(key, serializeUserSettings(settings));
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
    const changedColumns = Object.entries(columnVisibility).filter(([id, visible]) => visible !== (defaultColumnVisibility?.[id] ?? true));
    return changedColumns.length > 0 ? Object.fromEntries(changedColumns) : undefined;
}

function getColumnVisibilitySettings(
    key: string,
    userSettings: UserSettings,
    defaultColumnVisibility: ColumnVisibilityState | undefined,
): StoredTableSettings {
    return {
        columnVisibility: mergeColumnVisibility(defaultColumnVisibility, userSettings.columnVisibility),
        onColumnVisibilityChange: (updater) => {
            const latestSettings = readUserSettings(key);
            const columnVisibility = functionalUpdate(updater, mergeColumnVisibility(defaultColumnVisibility, latestSettings.columnVisibility));
            writeUserSettings(key, {
                ...latestSettings,
                columnVisibility: columnVisibilityDifferentFromDefault(defaultColumnVisibility, columnVisibility),
            });
        },
    };
}

function getPaginationSettings(key: string, userSettings: UserSettings, options: StoredPagedTableSettingsOptions): PaginationSettings {
    const { pageSize: defaultPageSize, pageSizeOptions = defaultPageSizeOptions, pageIndex, onPageIndexChange } = options;

    function pageSizeOf(settings: UserSettings): number {
        return settings.pageSize !== undefined && pageSizeOptions.includes(settings.pageSize) ? settings.pageSize : defaultPageSize;
    }

    return {
        pagination: { pageIndex, pageSize: pageSizeOf(userSettings) },
        onPaginationChange: (updater) => {
            const latestSettings = readUserSettings(key);
            const pageSize = pageSizeOf(latestSettings);
            const next = functionalUpdate(updater, { pageIndex, pageSize });
            if (next.pageSize !== pageSize) {
                writeUserSettings(key, { ...latestSettings, pageSize: next.pageSize === defaultPageSize ? undefined : next.pageSize });
            }
            if (next.pageIndex !== pageIndex) {
                onPageIndexChange(next.pageIndex);
            }
        },
    };
}

/**
 * Stores the page size and the column visibility of a table in `localStorage`.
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
    const key = `@dextinity/ui/table:${storageKey}`;
    const storedValue = useSyncExternalStore(
        subscribe,
        () => readStoredValue(key),
        () => null,
    );
    const userSettings = parseUserSettings(storedValue);
    const columnVisibilitySettings = getColumnVisibilitySettings(key, userSettings, options.columnVisibility);

    if (options.pageSize === undefined) {
        return columnVisibilitySettings;
    }
    return { ...columnVisibilitySettings, ...getPaginationSettings(key, userSettings, options) };
}
