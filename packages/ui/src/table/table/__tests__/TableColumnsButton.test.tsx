import { createColumnHelper, type TableOptions } from "@tanstack/react-table";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { render } from "../../../intl/__tests__/renderWithIntl";
import { selectionColumn } from "../selectionColumn";
import { Table } from "../Table";
import { TableColumnsButton } from "../TableColumnsButton";
import { type DefaultTableFeatures, useTable } from "../useTable";

afterEach(cleanup);

interface JobAd {
    id: string;
    title: string;
    location: string;
}

const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
const columns = columnHelper.columns([
    columnHelper.accessor("title", { header: "Title" }),
    columnHelper.accessor("location", { header: "Location" }),
]);

function JobAdsColumnsButton({
    open,
    columns: columnsProp = columns,
    hiddenColumns = [],
}: {
    open: boolean;
    columns?: TableOptions<DefaultTableFeatures, JobAd>["columns"];
    hiddenColumns?: string[];
}) {
    const table = useTable({
        columns: columnsProp,
        data: [],
        initialState: { columnVisibility: Object.fromEntries(hiddenColumns.map((id) => [id, false])) },
    });
    return <TableColumnsButton table={table} open={open} onOpenChange={vi.fn()} />;
}

describe("TableColumnsButton", () => {
    it("emits the root class, and data-open only while the menu is open", () => {
        const { rerender } = render(<JobAdsColumnsButton open={false} />);

        const button = screen.getByRole("button", { name: "Columns" });
        expect(button.className).toContain("dextinityTableColumnsButton");
        expect(button.hasAttribute("data-open")).toBe(false);

        rerender(<JobAdsColumnsButton open />);

        expect(button.hasAttribute("data-open")).toBe(true);
    });

    it("names a column in the menu by its meta.label", async () => {
        const labelledColumns = columnHelper.columns([
            columnHelper.accessor("title", { header: "Title" }),
            columnHelper.accessor("location", { header: "Loc.", meta: { label: "Work location" } }),
        ]);
        render(<JobAdsColumnsButton open columns={labelledColumns} />);

        expect(await screen.findByRole("menuitemcheckbox", { name: "Work location" })).toBeInTheDocument();
    });

    it("keeps the last column with data visible, also next to the selection column", async () => {
        const selectableColumns = columnHelper.columns([
            columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
            ...columns,
        ]);
        render(<JobAdsColumnsButton open columns={selectableColumns} hiddenColumns={["location"]} />);

        expect(await screen.findByRole("menuitemcheckbox", { name: "Title" })).toHaveAttribute("aria-disabled", "true");
    });

    it("goes back to the first page when it hides a sorted column", async () => {
        function PagedJobAdsTable() {
            const table = useTable({
                columns,
                data: [
                    { id: "1", title: "Accountant", location: "Zurich" },
                    { id: "2", title: "Baker", location: "Bern" },
                ],
                initialState: {
                    sorting: [
                        { id: "title", desc: false },
                        { id: "location", desc: false },
                    ],
                    pagination: { pageIndex: 1, pageSize: 1 },
                },
            });
            return (
                <>
                    <TableColumnsButton table={table} open onOpenChange={vi.fn()} />
                    <Table table={table} aria-label="Job ads" />
                </>
            );
        }
        render(<PagedJobAdsTable />);

        fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Title" }));

        expect(screen.getByRole("cell", { name: "Bern" })).toBeInTheDocument();
    });

    it("removes a column from the sort when it hides the column", async () => {
        function SortedJobAdsTable() {
            const table = useTable({
                columns,
                data: [],
                initialState: {
                    sorting: [
                        { id: "title", desc: false },
                        { id: "location", desc: false },
                    ],
                },
            });
            return (
                <>
                    <TableColumnsButton table={table} open onOpenChange={vi.fn()} />
                    <Table table={table} aria-label="Job ads" />
                </>
            );
        }
        render(<SortedJobAdsTable />);

        fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Title" }));

        expect(screen.queryByRole("columnheader", { name: "Title" })).not.toBeInTheDocument();
        expect(screen.getByRole("columnheader", { name: "Location" })).toHaveAttribute("aria-sort", "ascending");
        expect(screen.getByRole("button", { name: "Location" })).not.toHaveAccessibleDescription();
    });
});
