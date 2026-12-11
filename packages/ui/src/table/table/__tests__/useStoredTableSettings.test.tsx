import { act, renderHook } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useStoredTableSettings } from "../useStoredTableSettings";

afterEach(() => localStorage.clear());

describe("useStoredTableSettings", () => {
    it("keeps the page size and the hidden columns, but not the page, after a remount with the same key", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { pageSize: 10 }));
        act(() => first.result.current.onPaginationChange({ pageIndex: 2, pageSize: 25 }));
        act(() => first.result.current.onColumnVisibilityChange({ location: false }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { pageSize: 10 }));

        expect(result.current.pagination).toEqual({ pageIndex: 0, pageSize: 25 });
        expect(result.current.columnVisibility).toEqual({ location: false });
    });

    it("doesn't show the settings of one key to another key", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { pageSize: 10 }));
        act(() => first.result.current.onPaginationChange({ pageIndex: 0, pageSize: 25 }));
        act(() => first.result.current.onColumnVisibilityChange({ location: false }));
        first.unmount();

        const { result } = renderHook(() => useStoredTableSettings("applicantsTable", { pageSize: 10 }));

        expect(result.current.pagination).toEqual({ pageIndex: 0, pageSize: 10 });
        expect(result.current.columnVisibility).toEqual({});
    });

    it("applies the default visibility of a column that the stored settings don't contain", () => {
        const first = renderHook(() => useStoredTableSettings("jobAdsTable", { pageSize: 10, columnVisibility: { updated: false } }));
        act(() => first.result.current.onColumnVisibilityChange({ updated: false, location: false }));
        first.unmount();

        const { result } = renderHook(() =>
            useStoredTableSettings("jobAdsTable", { pageSize: 10, columnVisibility: { updated: false, internalNotes: false } }),
        );

        expect(result.current.columnVisibility).toEqual({ updated: false, internalNotes: false, location: false });
    });

    it.each([
        { stored: "not JSON" },
        { stored: JSON.stringify({ pageSize: "25", columnVisibility: { location: "hidden" } }) },
        { stored: JSON.stringify({ pageSize: -25, columnVisibility: ["location"] }) },
    ])("ignores the invalid stored settings $stored", ({ stored }) => {
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", stored);

        const { result } = renderHook(() => useStoredTableSettings("jobAdsTable", { pageSize: 10 }));

        expect(result.current.pagination).toEqual({ pageIndex: 0, pageSize: 10 });
        expect(result.current.columnVisibility).toEqual({});
    });

    it("hydrates the defaults of the server without a mismatch and shows the stored page size afterwards", async () => {
        function PageSize() {
            return <span>{useStoredTableSettings("jobAdsTable", { pageSize: 10 }).pagination.pageSize}</span>;
        }
        const container = document.createElement("div");
        container.innerHTML = renderToString(<PageSize />);
        document.body.append(container);
        localStorage.setItem("@dextinity/ui/table:jobAdsTable", JSON.stringify({ pageSize: 25 }));

        const onRecoverableError = vi.fn();
        const root = await act(async () => hydrateRoot(container, <PageSize />, { onRecoverableError }));

        expect(onRecoverableError).not.toHaveBeenCalled();
        expect(container.textContent).toBe("25");
        act(() => root.unmount());
        container.remove();
    });
});
