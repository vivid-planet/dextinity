import { createColumnHelper, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MenuItem } from "../../../components/menu/MenuItem";
import { TableActionsCell } from "../../../components/table/TableActionsCell";
import { actionsColumn } from "../actionsColumn";
import { reorderColumn } from "../reorderColumn";
import { selectionColumn } from "../selectionColumn";
import { Table, type TableProps } from "../Table";
import { type DefaultTableFeatures, useTable } from "../useTable";

afterEach(cleanup);

interface JobAd {
    id: string;
    title: string;
    applicants: number;
}

const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
const columns = columnHelper.columns([
    columnHelper.accessor("title", { header: "Title" }),
    columnHelper.accessor("applicants", { header: "Applicants", size: 120, meta: { align: "end" } }),
    columnHelper.display({
        ...actionsColumn(),
        cell: ({ row }) => (
            <TableActionsCell label={`Actions for ${row.original.title}`} open={false} onOpenChange={vi.fn()}>
                <MenuItem label="Edit" />
            </TableActionsCell>
        ),
    }),
]);

const reorderableColumns = columnHelper.columns([
    columnHelper.display(reorderColumn({ getRowName: (row) => row.original.title })),
    columnHelper.accessor("title", { header: "Title" }),
]);

function JobAdsTable({
    jobAds,
    rowSelection = {},
    pageSize,
    sorting = [],
    ...props
}: { jobAds: JobAd[]; rowSelection?: RowSelectionState; pageSize?: number; sorting?: SortingState } & Omit<
    TableProps<DefaultTableFeatures, JobAd>,
    "table"
>) {
    const table = useTable({
        columns,
        data: jobAds,
        getRowId: (jobAd) => jobAd.id,
        initialState: { sorting },
        state: { rowSelection, ...(pageSize != null && { pagination: { pageIndex: 0, pageSize } }) },
    });
    return <Table table={table} aria-label="Job ads" {...props} />;
}

describe("Table", () => {
    it("renders the contract classes", () => {
        render(<JobAdsTable jobAds={[{ id: "1", title: "Senior UX Designer", applicants: 12 }]} pageSize={10} />);

        expect(screen.getByRole("table").closest(".dextinityTableRoot")).toHaveClass("dextinityTable");
        expect(screen.getByText("Actions")).toHaveClass("dextinityTable__hiddenTitle");
        expect(screen.getByRole("navigation")).toHaveClass("dextinityTable__pagination");
    });

    it("renders the contract of the loading state only while it loads", () => {
        const { container, rerender } = render(<JobAdsTable jobAds={[]} loading />);

        const root = screen.getByRole("table").closest(".dextinityTable");
        expect(root).toHaveAttribute("data-loading", "");
        expect(container.querySelector("tbody > tr")).toHaveClass("dextinityTable__placeholderRow");

        rerender(<JobAdsTable jobAds={[]} />);

        expect(root).not.toHaveAttribute("data-loading");
    });

    it("takes the column widths from size and meta.width, and leaves a column without size the remaining space", () => {
        const { container } = render(<JobAdsTable jobAds={[]} />);

        const [title, applicants, actions] = container.querySelectorAll("col");
        expect(title.style.getPropertyValue("--_column-width")).toBe("");
        expect(applicants.style.getPropertyValue("--_column-width")).toBe("120px");
        expect(actions.style.getPropertyValue("--_column-width")).toBe("var(--dextinity-table-root-actions-column-width)");
    });

    it("aligns the title and the cells of a column by its meta", () => {
        render(<JobAdsTable jobAds={[{ id: "1", title: "Senior UX Designer", applicants: 12 }]} />);

        expect(screen.getByRole("columnheader", { name: "Applicants" })).toHaveAttribute("data-align", "end");
        expect(screen.getByRole("cell", { name: "12" })).toHaveAttribute("data-align", "end");
    });

    it("renders the cell of a column with rendersOwnCell as the row's cell", () => {
        render(<JobAdsTable jobAds={[{ id: "1", title: "Senior UX Designer", applicants: 12 }]} />);

        const row = screen.getByRole("row", { name: /Senior UX Designer/ });
        expect(within(row).getAllByRole("cell")).toHaveLength(3);
        expect(within(row).getAllByRole("cell")[2]).toHaveClass("dextinityTableActionsCell");
    });

    it("shows only the empty state in one cell across all columns, without the header row and the page controls", () => {
        render(<JobAdsTable jobAds={[]} emptyState="No job ads" pageSize={10} />);

        expect(screen.getByRole("cell", { name: "No job ads" })).toHaveAttribute("colspan", "3");
        expect(screen.getByRole("cell", { name: "No job ads" })).toHaveClass("dextinityTable__emptyState");
        expect(screen.queryByRole("columnheader")).not.toBeInTheDocument();
        expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });

    it("passes the props of getRowProps to the row", () => {
        render(
            <JobAdsTable
                jobAds={[
                    { id: "1", title: "Senior UX Designer", applicants: 12 },
                    { id: "2", title: "Frontend Developer", applicants: 4 },
                ]}
                getRowProps={(row) => (row.id === "2" ? { selected: true, "aria-current": true, "data-id": row.id } : {})}
            />,
        );

        const row = screen.getByRole("row", { name: /Frontend Developer/ });
        expect(row).toHaveAttribute("data-selected", "");
        expect(row).toHaveAttribute("aria-current", "true");
        expect(row).toHaveAttribute("data-id", "2");
        expect(screen.getByRole("row", { name: /Senior UX Designer/ })).not.toHaveAttribute("aria-current");
    });

    it("disables the select-all checkbox while no row on the page can be selected", () => {
        function SelectableJobAdsTable() {
            const table = useTable({
                columns: columnHelper.columns([columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` }))]),
                data: [{ id: "1", title: "Senior UX Designer", applicants: 12 }],
                enableRowSelection: false,
                state: { rowSelection: {} },
            });
            return <Table table={table} aria-label="Job ads" />;
        }
        render(<SelectableJobAdsTable />);

        expect(screen.getByRole("checkbox", { name: "Select all rows on this page" })).toHaveAttribute("aria-disabled", "true");
    });

    it("shows a row as selected while it is open or in rowSelection", () => {
        render(
            <JobAdsTable
                jobAds={[
                    { id: "1", title: "Senior UX Designer", applicants: 12 },
                    { id: "2", title: "Frontend Developer", applicants: 4 },
                    { id: "3", title: "Product Owner CMS", applicants: 7 },
                ]}
                rowSelection={{ "2": true }}
                getRowProps={(row) => ({ selected: row.id === "1" })}
            />,
        );

        expect(screen.getByRole("row", { name: /Senior UX Designer/ })).toHaveAttribute("data-selected", "");
        expect(screen.getByRole("row", { name: /Frontend Developer/ })).toHaveAttribute("data-selected", "");
        expect(screen.getByRole("row", { name: /Product Owner CMS/ })).not.toHaveAttribute("data-selected");
    });

    it("marks the table busy while it loads", () => {
        render(<JobAdsTable jobAds={[]} loading />);

        expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
    });

    it("hides the placeholder rows from screen readers", () => {
        render(<JobAdsTable jobAds={[]} loading />);

        expect(screen.getAllByRole("row")).toHaveLength(1);
    });

    it("shows no empty state while the first rows load", () => {
        render(<JobAdsTable jobAds={[]} emptyState="No job ads" loading />);

        expect(screen.queryByText("No job ads")).not.toBeInTheDocument();
    });

    it("shows no page controls while it loads its first rows", () => {
        render(<JobAdsTable jobAds={[]} pageSize={10} loading />);

        expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    it("shows all rows and no page controls while the table has no page size", () => {
        const jobAds = Array.from({ length: 11 }, (_, index) => ({ id: String(index + 1), title: `Job ad ${index + 1}`, applicants: index }));
        render(<JobAdsTable jobAds={jobAds} />);

        expect(screen.getAllByRole("row")).toHaveLength(12);
        expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    });

    it("gives aria-sort to the first of several sorted columns only, and the position and order of each to the description of its title", () => {
        render(
            <JobAdsTable
                jobAds={[]}
                sorting={[
                    { id: "title", desc: false },
                    { id: "applicants", desc: true },
                ]}
            />,
        );

        expect(screen.getByRole("columnheader", { name: "Title" })).toHaveAttribute("aria-sort", "ascending");
        expect(screen.getByRole("columnheader", { name: "Applicants" })).not.toHaveAttribute("aria-sort");
        expect(screen.getByRole("button", { name: "Title" })).toHaveAccessibleDescription("Sort level 1, ascending");
        expect(screen.getByRole("button", { name: "Applicants" })).toHaveAccessibleDescription("Sort level 2, descending");
    });

    it("sorts by a column after the sorted ones on Ctrl+Enter", () => {
        render(<JobAdsTable jobAds={[]} sorting={[{ id: "title", desc: false }]} />);

        fireEvent.keyDown(screen.getByRole("button", { name: "Applicants" }), { key: "Enter", ctrlKey: true });

        expect(screen.getByRole("button", { name: "Title" })).toHaveAccessibleDescription("Sort level 1, ascending");
        expect(screen.getByRole("button", { name: "Applicants" })).toHaveAccessibleDescription("Sort level 2, descending");
    });

    it("shows how to sort by an unsorted column after the sorted ones, in their sort order, in the tooltip of its title", async () => {
        function SortedJobAdsTable() {
            const table = useTable({
                columns: columnHelper.columns([
                    columnHelper.accessor("title", { header: "Title" }),
                    columnHelper.accessor("applicants", { header: "Applicants" }),
                    columnHelper.accessor("id", { header: "ID" }),
                ]),
                data: [],
                initialState: {
                    sorting: [
                        { id: "applicants", desc: true },
                        { id: "title", desc: false },
                    ],
                },
            });
            return <Table table={table} aria-label="Job ads" />;
        }
        render(<SortedJobAdsTable />);

        screen.getByRole("button", { name: "ID" }).focus();

        expect(await screen.findByRole("tooltip")).toHaveTextContent(/^Shift\+click to sort by Applicants, Title, then ID$/);
    });

    it("keeps the rows while it loads them again", () => {
        render(<JobAdsTable jobAds={[{ id: "1", title: "Senior UX Designer", applicants: 12 }]} loading />);

        expect(screen.getByRole("row", { name: /Senior UX Designer/ })).toBeVisible();
    });

    it("renders the contract of a row that is dragged by its handle", () => {
        function ReorderableTable() {
            const table = useTable({
                columns: reorderableColumns,
                data: [
                    { id: "1", title: "Senior UX Designer", applicants: 12 },
                    { id: "2", title: "Frontend Developer", applicants: 31 },
                ],
                getRowId: (jobAd) => jobAd.id,
            });
            return <Table table={table} aria-label="Job ads" onRowMove={vi.fn()} />;
        }
        render(<ReorderableTable />);

        const handle = screen.getByRole("button", { name: "Move Senior UX Designer" });
        const [, draggedRow, targetRow] = screen.getAllByRole("row");
        const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn() };
        expect(handle).toHaveClass("dextinityRowReorderHandle");
        expect(draggedRow).not.toHaveAttribute("data-dragging");

        fireEvent.dragStart(handle, { dataTransfer });
        fireEvent.dragOver(targetRow, { dataTransfer });

        expect(draggedRow).toHaveAttribute("data-dragging", "");
        expect(targetRow).toHaveAttribute("data-drop", "after");

        fireEvent.dragLeave(targetRow, { dataTransfer });
        expect(targetRow).not.toHaveAttribute("data-drop");
    });

    it("shows no row handles without onRowMove, also while it is sorted", () => {
        function SortedTable() {
            const table = useTable({
                columns: reorderableColumns,
                data: [{ id: "1", title: "Senior UX Designer", applicants: 12 }],
                getRowId: (jobAd) => jobAd.id,
                initialState: { sorting: [{ id: "title", desc: false }] },
            });
            return <Table table={table} aria-label="Job ads" />;
        }
        render(<SortedTable />);

        expect(screen.queryByRole("button", { name: "Move Senior UX Designer" })).not.toBeInTheDocument();
    });
});
