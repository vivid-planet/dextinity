import { type ColumnVisibilityState, functionalUpdate, type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useState, useSyncExternalStore } from "react";

export interface StoredTableSettingsOptions {
    /** The page size until the user picks another one. */
    pageSize: number;
    /** The visibility of each column until the user shows or hides it, e.g. `{ updated: false }`. */
    columnVisibility?: ColumnVisibilityState;
}

export interface StoredTableSettings {
    pagination: PaginationState;
    onPaginationChange: OnChangeFn<PaginationState>;
    columnVisibility: ColumnVisibilityState;
    onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColumnVisibility(value: unknown): value is ColumnVisibilityState {
    return isRecord(value) && Object.values(value).every((visible) => typeof visible === "boolean");
}

function readStoredSettings(key: string): Partial<StoredTableSettingsOptions> {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "{}");
        if (!isRecord(stored)) {
            return {};
        }
        const { pageSize, columnVisibility } = stored;
        return {
            pageSize: typeof pageSize === "number" && Number.isInteger(pageSize) && pageSize > 0 ? pageSize : undefined,
            columnVisibility: isColumnVisibility(columnVisibility) ? columnVisibility : undefined,
        };
    } catch {
        return {};
    }
}

function writeStoredSettings(key: string, settings: StoredTableSettingsOptions) {
    try {
        localStorage.setItem(key, JSON.stringify(settings));
    } catch {
        // `localStorage` throws when the user blocks site data or the storage is full. The settings then apply until a reload.
    }
}

function subscribeToNothing() {
    return () => {};
}

/**
 * Keeps the page size and the visibility of the columns of a table in `localStorage`, so the table shows them again after a reload. Pass
 * its state and handlers to `useTable`:
 *
 * ```tsx
 * const { pagination, onPaginationChange, columnVisibility, onColumnVisibilityChange } = useStoredTableSettings("jobAdsTable", {
 *     pageSize: 25,
 * });
 * const table = useTable({ columns, data: jobAds, state: { pagination, columnVisibility }, onPaginationChange, onColumnVisibilityChange });
 * ```
 *
 * The table starts on the first page. On the server and during hydration, the hook returns the defaults.
 *
 * @param storageKey The name of the table, unique in the app, e.g. `"jobAdsTable"`.
 * @param options The settings until the user changes them.
 */
export function useStoredTableSettings(storageKey: string, options: StoredTableSettingsOptions): StoredTableSettings {
    const { pageSize: defaultPageSize, columnVisibility: defaultColumnVisibility } = options;
    const key = `@dextinity/ui/table:${storageKey}`;
    const isHydrated = useSyncExternalStore(
        subscribeToNothing,
        () => true,
        () => false,
    );
    const [loadedKey, setLoadedKey] = useState<string>();
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: defaultPageSize });
    const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({ ...defaultColumnVisibility });

    if (isHydrated && loadedKey !== key) {
        const stored = readStoredSettings(key);
        setLoadedKey(key);
        setPagination({ pageIndex: 0, pageSize: stored.pageSize ?? defaultPageSize });
        setColumnVisibility({ ...defaultColumnVisibility, ...stored.columnVisibility });
    }

    return {
        pagination,
        onPaginationChange: (updater) => {
            const next = functionalUpdate(updater, pagination);
            setPagination(next);
            if (next.pageSize !== pagination.pageSize) {
                writeStoredSettings(key, { pageSize: next.pageSize, columnVisibility });
            }
        },
        columnVisibility,
        onColumnVisibilityChange: (updater) => {
            const next = functionalUpdate(updater, columnVisibility);
            setColumnVisibility(next);
            writeStoredSettings(key, { pageSize: pagination.pageSize, columnVisibility: next });
        },
    };
}
