import { type ColumnVisibilityState, functionalUpdate, type OnChangeFn, type PaginationState } from "@tanstack/react-table";
import { useEffect, useState, useSyncExternalStore } from "react";

export interface StoredTableSettingsOptions {
    /** The page size until the user picks another one. */
    pageSize: number;
    /** The visibility of each column until the user shows or hides it, e.g. `{ updated: false }`. */
    columnVisibility?: ColumnVisibilityState;
}

interface StoredTableSettings {
    pagination: PaginationState;
    onPaginationChange: OnChangeFn<PaginationState>;
    columnVisibility: ColumnVisibilityState;
    onColumnVisibilityChange: OnChangeFn<ColumnVisibilityState>;
}

type UserSettings = Partial<StoredTableSettingsOptions>;

interface Settings {
    key?: string;
    pageIndex: number;
    user: UserSettings;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isColumnVisibility(value: unknown): value is ColumnVisibilityState {
    return isRecord(value) && Object.values(value).every((visible) => typeof visible === "boolean");
}

function readUserSettings(key: string): UserSettings {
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

function writeUserSettings(key: string, user: UserSettings) {
    const json = JSON.stringify(user);
    try {
        if (json === "{}") {
            localStorage.removeItem(key);
        } else {
            localStorage.setItem(key, json);
        }
    } catch {
        // `localStorage` throws when the user blocks site data or the storage is full. The settings then apply until a reload.
    }
}

function subscribeToNothing() {
    return () => {};
}

/**
 * Keeps the page size and the visibility of the columns of a table in `localStorage`:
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
    const [settings, setSettings] = useState<Settings>({ pageIndex: 0, user: {} });

    if (isHydrated && settings.key !== key) {
        setSettings({ key, pageIndex: 0, user: readUserSettings(key) });
    }

    useEffect(() => {
        if (settings.key !== undefined) {
            writeUserSettings(settings.key, settings.user);
        }
    }, [settings.key, settings.user]);

    function paginationOf({ pageIndex, user }: Settings): PaginationState {
        return { pageIndex, pageSize: user.pageSize ?? defaultPageSize };
    }

    function columnVisibilityOf({ user }: Settings): ColumnVisibilityState {
        return { ...defaultColumnVisibility, ...user.columnVisibility };
    }

    return {
        pagination: paginationOf(settings),
        onPaginationChange: (updater) =>
            setSettings((previous) => {
                const { pageIndex, pageSize } = functionalUpdate(updater, paginationOf(previous));
                const user = pageSize === paginationOf(previous).pageSize ? previous.user : { ...previous.user, pageSize };
                return { ...previous, pageIndex, user };
            }),
        columnVisibility: columnVisibilityOf(settings),
        onColumnVisibilityChange: (updater) =>
            setSettings((previous) => {
                const next = functionalUpdate(updater, columnVisibilityOf(previous));
                const changed = Object.entries(next).filter(([id, visible]) => visible !== (defaultColumnVisibility?.[id] ?? true));
                return { ...previous, user: { ...previous.user, columnVisibility: Object.fromEntries(changed) } };
            }),
    };
}
