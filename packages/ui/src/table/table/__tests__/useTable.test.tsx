import { createColumnHelper } from "@tanstack/react-table";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type DefaultTableFeatures, useTable } from "../useTable";

interface JobAd {
    id: string;
    location: string;
}

const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
const columns = columnHelper.columns([columnHelper.accessor("location", { header: "Location" })]);
const jobAds: JobAd[] = [
    { id: "1", location: "Vienna" },
    { id: "2", location: "Graz" },
];

function useJobAdsTable() {
    return useTable({ columns, data: jobAds, getRowId: (jobAd) => jobAd.id });
}

type JobAdsTable = ReturnType<typeof useJobAdsTable>;

describe("useTable", () => {
    it.each<{ change: string; filter: (table: JobAdsTable) => void }>([
        { change: "the search", filter: (table) => table.setGlobalFilter("Graz") },
        { change: "a column filter", filter: (table) => table.getColumn("location")?.setFilterValue("Graz") },
    ])("clears the selection when $change changes in the table's own state", ({ filter }) => {
        const { result } = renderHook(() => useJobAdsTable());
        act(() => result.current.setRowSelection({ "1": true }));

        act(() => filter(result.current));

        expect(result.current.getSelectedRowModel().rows).toHaveLength(0);
    });
});
