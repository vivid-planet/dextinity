import { act, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { type TableSettingsStore, useStoredTableSettings } from "../useStoredTableSettings";

afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

const page = { pageIndex: 0, onPageIndexChange: () => {} };

function createMemoryStore(values: Record<string, string>): TableSettingsStore {
    const listeners = new Set<() => void>();
    return {
        get: (key) => values[key] ?? null,
        set: (key, value) => {
            if (value === null) {
                delete values[key];
            } else {
                values[key] = value;
            }
            for (const listener of listeners) {
                listener();
            }
        },
        subscribe: (onChange) => {
            listeners.add(onChange);
            return () => listeners.delete(onChange);
        },
    };
}

describe("useStoredTableSettings", () => {
    it("keeps the page size and the hidden columns after a remount with the same key", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));
        act(() => first.result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));
        act(() => first.result.current.onColumnVisibilityChange({ location: false }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));

        expect(result.current.pagination.pageSize).toBe(25);
        expect(result.current.columnVisibility).toEqual({ location: false });
    });

    it("doesn't show the settings of one key to another key", () => {
        const { result, rerender } = renderHook(({ storageKey }) => useStoredTableSettings(storageKey, { ...page, pageSize: 10 }), {
            initialProps: { storageKey: "jobAdsTable" },
        });
        act(() => result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));
        act(() => result.current.onColumnVisibilityChange({ location: false }));

        rerender({ storageKey: "applicantsTable" });

        expect(result.current.pagination.pageSize).toBe(10);
        expect(result.current.columnVisibility).toEqual({});
    });

    it("keeps both of two changes of different settings in one update", () => {
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));

        act(() => {
            result.current.onPaginationChange({ pageIndex: 0, pageSize: 50 });
            result.current.onColumnVisibilityChange({ location: false });
        });

        expect(result.current.pagination.pageSize).toBe(50);
        expect(result.current.columnVisibility).toEqual({ location: false });
    });

    it("applies a new default page size after the user picked the old default again", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));
        act(() => first.result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));
        act(() => first.result.current.onPaginationChange({ pageIndex: 0, pageSize: 10 }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 50 }));

        expect(result.current.pagination.pageSize).toBe(50);
    });

    it("ignores a stored page size that the table doesn't offer", () => {
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 10 }));

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 25, pageSizeOptions: [25, 50, 100] }));

        expect(result.current.pagination.pageSize).toBe(25);
    });

    it("returns no pagination without a page size", () => {
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 25 }));

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable"));

        expect(result.current).not.toHaveProperty("pagination");
    });

    it("applies the default visibility of a column that the stored settings don't contain", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { columnVisibility: { updated: false } }));
        act(() => first.result.current.onColumnVisibilityChange({ updated: false, location: false }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { columnVisibility: { updated: false, internalNotes: false } }));

        expect(result.current.columnVisibility).toEqual({ updated: false, internalNotes: false, location: false });
    });

    it("keeps a column shown that is hidden by default after a remount", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { columnVisibility: { updated: false } }));
        act(() => first.result.current.onColumnVisibilityChange({ updated: true }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { columnVisibility: { updated: false } }));

        expect(result.current.columnVisibility).toEqual({ updated: true });
    });

    it("shows a column that is hidden by default when the column visibility is reset to an empty object", () => {
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { columnVisibility: { updated: false } }));

        act(() => result.current.onColumnVisibilityChange({}));

        expect(result.current.columnVisibility).toEqual({ updated: true });
    });

    it("keeps the page size that another tab stored when this tab hides a column", () => {
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 25 }));

        act(() => result.current.onColumnVisibilityChange({ location: false }));

        expect(result.current.pagination.pageSize).toBe(25);
    });

    it("keeps the hidden columns that another tab stored when this tab changes the page size", () => {
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ columnVisibility: { location: false } }));

        act(() => result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));

        expect(result.current.columnVisibility).toEqual({ location: false });
    });

    it("goes to the first page when another tab changes the page size", () => {
        const onPageIndexChange = vi.fn();
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { pageIndex: 4, onPageIndexChange, pageSize: 10 }));
        const newValue = JSON.stringify({ pageSize: 25 });

        act(() => {
            localStorage.setItem("@dextinity/ui/table:jobAdsTable", newValue);
            window.dispatchEvent(new StorageEvent("storage", { key: "@dextinity/ui/table:jobAdsTable", oldValue: null, newValue }));
        });

        expect(result.current.pagination.pageSize).toBe(25);
        expect(onPageIndexChange).toHaveBeenCalledWith(0);
    });

    it("doesn't change the page index when another tab changes the page size on the first page", () => {
        const onPageIndexChange = vi.fn();
        renderHook(() => useStoredTableSettings("jobAdsTable", { pageIndex: 0, onPageIndexChange, pageSize: 10 }));
        const newValue = JSON.stringify({ pageSize: 25 });

        act(() => {
            localStorage.setItem("@dextinity/ui/table:jobAdsTable", newValue);
            window.dispatchEvent(new StorageEvent("storage", { key: "@dextinity/ui/table:jobAdsTable", oldValue: null, newValue }));
        });

        expect(onPageIndexChange).not.toHaveBeenCalled();
    });

    it("goes to the first page only once when the page size changes before the app updates the page index", () => {
        const onPageIndexChange = vi.fn();
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { pageIndex: 4, onPageIndexChange, pageSize: 10 }));

        act(() => result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));

        expect(onPageIndexChange.mock.calls).toEqual([[0]]);
    });

    it("keeps the page index of the URL when the key changes to one with another stored page size", () => {
        localStorage.setItem("@dextinity/ui/table:applicantsTable", JSON.stringify({ pageSize: 25 }));
        const onPageIndexChange = vi.fn();
        const { rerender } = renderHook(
            ({ storageKey, pageIndex }) => useStoredTableSettings(storageKey, { pageIndex, onPageIndexChange, pageSize: 10 }),
            { initialProps: { storageKey: "jobAdsTable", pageIndex: 0 } },
        );

        rerender({ storageKey: "applicantsTable", pageIndex: 3 });

        expect(onPageIndexChange).not.toHaveBeenCalled();
    });

    it("applies a change when the browser blocks storing it", () => {
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
        });
        const { result } = renderHook(() => useStoredTableSettings("blockedStorageTable", { ...page, pageSize: 10 }));

        act(() => result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));

        expect(result.current.pagination.pageSize).toBe(25);
    });

    it.each([
        { stored: "not JSON" },
        { stored: JSON.stringify({ pageSize: "25" }) },
        { stored: JSON.stringify({ pageSize: -25 }) },
        { stored: JSON.stringify({ columnVisibility: ["location"] }) },
        { stored: JSON.stringify({ columnVisibility: { location: "hidden" } }) },
    ])("ignores the invalid stored settings $stored", ({ stored }) => {
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", stored);

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }));

        expect(result.current.pagination.pageSize).toBe(10);
        expect(result.current.columnVisibility).toEqual({});
    });

    it("reads and writes the settings in the given store instead of localStorage", () => {
        const values = { jobAdsTable: JSON.stringify({ pageSize: 25 }) };
        const store = createMemoryStore(values);
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10, store }));
        expect(result.current.pagination.pageSize).toBe(25);

        act(() => result.current.onColumnVisibilityChange({ location: false }));

        expect(result.current.columnVisibility).toEqual({ location: false });
        expect(values).toEqual({ jobAdsTable: JSON.stringify({ pageSize: 25, columnVisibility: { location: false } }) });
        expect(localStorage.length).toBe(0);
    });

    it("shows the page size that the given store changes, e.g. after it loaded the user profile", () => {
        const store = createMemoryStore({});
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10, store }));

        act(() => store.set("jobAdsTable", JSON.stringify({ pageSize: 25 })));

        expect(result.current.pagination.pageSize).toBe(25);
    });

    it("goes to the first page when the given store changes the page size", () => {
        const store = createMemoryStore({});
        const onPageIndexChange = vi.fn();
        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { pageIndex: 4, onPageIndexChange, pageSize: 10, store }));

        act(() => store.set("jobAdsTable", JSON.stringify({ pageSize: 25 })));

        expect(result.current.pagination.pageSize).toBe(25);
        expect(onPageIndexChange).toHaveBeenCalledWith(0);
    });

    it("hydrates the defaults of the server without a mismatch and shows the stored page size afterwards", async () => {
        function PageSize() {
            return <span>{useStoredTableSettings("jobAdsTable", { ...page, pageSize: 10 }).pagination.pageSize}</span>;
        }
        const container = document.createElement("div");
        container.innerHTML = renderToString(<PageSize />);
        document.body.append(container);
        onTestFinished(() => container.remove());
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 25 }));

        const onRecoverableError = vi.fn();
        const root = await act(async () => hydrateRoot(container, <PageSize />, { onRecoverableError }));
        onTestFinished(() => act(() => root.unmount()));

        expect(onRecoverableError).not.toHaveBeenCalled();
        expect(container.textContent).toBe("25");
    });

    it("keeps the page index of the URL when the stored page size replaces the default of the server after hydration", async () => {
        const onPageIndexChange = vi.fn();
        function PageSize() {
            return <span>{useStoredTableSettings("jobAdsTable", { pageIndex: 4, onPageIndexChange, pageSize: 10 }).pagination.pageSize}</span>;
        }
        const container = document.createElement("div");
        container.innerHTML = renderToString(<PageSize />);
        document.body.append(container);
        onTestFinished(() => container.remove());
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 25 }));

        const root = await act(async () => hydrateRoot(container, <PageSize />));
        onTestFinished(() => act(() => root.unmount()));

        expect(container.textContent).toBe("25");
        expect(onPageIndexChange).not.toHaveBeenCalled();
    });
});
