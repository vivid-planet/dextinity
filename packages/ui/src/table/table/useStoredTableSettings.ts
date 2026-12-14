import { type ColumnVisibilityState, functionalUpdate, type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useSyncExternalStore } from "react";

import { defaultPageSizeOptions } from "../../components/pagination/Pagination";

export interface StoredTableSettingsOptions {
    /** The visibility of each column until the user shows or hides it, e.g. `{ updated: false }`. */
    columnVisibility?: ColumnVisibilityState;
    pageSize?: undefined;
}

export interface StoredPagedTableSettingsOptions extends Omit<StoredTableSettingsOptions, "pageSize"> {
    /** The page size until the user picks another one. */
    pageSize: number;
    /** The page sizes the table offers. A stored page size that isn't one of them is ignored. */
    pageSizeOptions?: number[];
    /** The current page, kept by the app, e.g. in `useState` or the URL. */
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

interface UserSettings {
    pageSize?: number;
    columnVisibility?: ColumnVisibilityState;
}

const storedValuesThatFailedToSave = new Map<string, string | null>();
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColumnVisibility(value: unknown): value is ColumnVisibilityState {
    return isRecord(value) && Object.values(value).every((visible) => typeof visible === "boolean");
}

function isPageSize(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function readStoredValue(key: string): string | null {
    if (storedValuesThatFailedToSave.has(key)) {
        return storedValuesThatFailedToSave.get(key) ?? null;
    }
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function parseUserSettings(storedValue: string | null): UserSettings {
    try {
        const stored: unknown = JSON.parse(storedValue ?? "{}");
        if (!isRecord(stored)) {
            return {};
        }
        const { pageSize, columnVisibility } = stored;
        return {
            pageSize: isPageSize(pageSize) ? pageSize : undefined,
            columnVisibility: isColumnVisibility(columnVisibility) ? columnVisibility : undefined,
        };
    } catch {
        return {};
    }
}

function writeUserSettings(key: string, user: UserSettings) {
    const json = JSON.stringify(user);
    const storedValue = json === "{}" ? null : json;
    try {
        if (storedValue === null) {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, storedValue);
        }
        storedValuesThatFailedToSave.delete(key);
    } catch {
        // `localStorage` throws when the user blocks site data or the storage is full. The settings then apply until a reload.
        storedValuesThatFailedToSave.set(key, storedValue);
    }
    for (const listener of listeners) {
        listener();
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
}

/**
 * Keeps the page size and the visibility of the columns of a table in `localStorage`. The app keeps the current page:
 *
 * ```tsx
 * const [pageIndex, setPageIndex] = useState(0);
 * const { pagination, onPaginationChange, columnVisibility, onColumnVisibilityChange } = useStoredTableSettings("jobAdsTable", {
 *     pageSize: 25,
 *     pageIndex,
 *     onPageIndexChange: setPageIndex,
 * });
 * const table = useTable({ columns, data: jobAds, state: { pagination, columnVisibility }, onPaginationChange, onColumnVisibilityChange });
 * ```
 *
 * Without `pageSize`, the hook keeps only the visibility of the columns. On the server and during hydration, it returns the defaults.
 *
 * @param storageKey The name of the table, unique in the app, e.g. `"jobAdsTable"`.
 * @param options The settings until the user changes them.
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
    const defaultColumnVisibility = options.columnVisibility;

    function columnVisibilityOf(user: UserSettings): ColumnVisibilityState {
        return { ...defaultColumnVisibility, ...user.columnVisibility };
    }

    const columnSettings: StoredTableSettings = {
        columnVisibility: columnVisibilityOf(parseUserSettings(storedValue)),
        onColumnVisibilityChange: (updater) => {
            const user = parseUserSettings(readStoredValue(key));
            const next = functionalUpdate(updater, columnVisibilityOf(user));
            const changed = Object.entries(next).filter(([id, visible]) => visible !== (defaultColumnVisibility?.[id] ?? true));
            writeUserSettings(key, { ...user, columnVisibility: changed.length > 0 ? Object.fromEntries(changed) : undefined });
        },
    };

    if (options.pageSize === undefined) {
        return columnSettings;
    }

    const { pageSize: defaultPageSize, pageSizeOptions = defaultPageSizeOptions, pageIndex, onPageIndexChange } = options;

    function pageSizeOf(user: UserSettings): number {
        return user.pageSize !== undefined && pageSizeOptions.includes(user.pageSize) ? user.pageSize : defaultPageSize;
    }

    return {
        ...columnSettings,
        pagination: { pageIndex, pageSize: pageSizeOf(parseUserSettings(storedValue)) },
        onPaginationChange: (updater) => {
            const user = parseUserSettings(readStoredValue(key));
            const pageSize = pageSizeOf(user);
            const next = functionalUpdate(updater, { pageIndex, pageSize });
            if (next.pageSize !== pageSize) {
                writeUserSettings(key, { ...user, pageSize: next.pageSize === defaultPageSize ? undefined : next.pageSize });
            }
            if (next.pageIndex !== pageIndex) {
                onPageIndexChange(next.pageIndex);
            }
        },
    };
}
