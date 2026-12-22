import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { render } from "../../../intl/__tests__/renderWithIntl";
import { selectionColumn } from "../selectionColumn";
import { Table } from "../Table";
import { type DefaultTableFeatures, useTable } from "../useTable";

afterEach(cleanup);

interface JobAd {
    id: string;
    title: string;
    applicants: number;
}

const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
const columns = columnHelper.columns([
    columnHelper.display(selectionColumn({ getLabel: (row) => `Select ${row.original.title}` })),
    columnHelper.accessor("title", { header: "Title" }),
    columnHelper.accessor("applicants", { header: "Applicants" }),
]);

const jobAds: JobAd[] = [
    { id: "1", title: "Job ad A", applicants: 3 },
    { id: "2", title: "Job ad B", applicants: 50 },
    { id: "3", title: "Job ad C", applicants: 1 },
    { id: "4", title: "Job ad D", applicants: 40 },
    { id: "5", title: "Job ad E", applicants: 2 },
];

function JobAdsTable({
    pagination,
    lockedId,
    enableRowRangeSelection,
}: {
    pagination?: PaginationState;
    lockedId?: string;
    enableRowRangeSelection?: boolean;
}) {
    const table = useTable({
        columns,
        data: jobAds,
        getRowId: (jobAd) => jobAd.id,
        enableRowSelection: (row) => row.original.id !== lockedId,
        enableRowRangeSelection,
        initialState: { sorting: [{ id: "applicants", desc: true }], pagination },
    });
    return <Table table={table} aria-label="Job ads" />;
}

function selectedTitles() {
    return screen
        .getAllByRole("checkbox", { checked: true })
        .map((checkbox) => checkbox.getAttribute("aria-label"))
        .toSorted();
}

describe("selectionColumn", () => {
    it("selects the shown rows from the last clicked row to a Shift-clicked row", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable />);

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad A", "Select Job ad B", "Select Job ad D", "Select Job ad E"]);
    });

    it("clears the range when the Shift-clicked checkbox is cleared", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable />);
        await user.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad D" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad B", "Select Job ad C"]);
    });

    it("skips rows that cannot be selected in a Shift-click range", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable lockedId="4" />);

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad A", "Select Job ad B", "Select Job ad E"]);
    });

    it("selects only the Shift-clicked row when no row is selected", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable />);

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad E"]);
    });

    it("selects only the Shift-clicked row when range selection is turned off", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable enableRowRangeSelection={false} />);

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad B", "Select Job ad E"]);
    });

    it("selects only the Shift-clicked row when the last clicked row is on another page", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable pagination={{ pageIndex: 0, pageSize: 2 }} />);

        await user.click(screen.getByRole("checkbox", { name: "Select Job ad B" }));
        await user.click(screen.getByRole("button", { name: "Page 2" }));
        await user.keyboard("{Shift>}");
        await user.click(screen.getByRole("checkbox", { name: "Select Job ad E" }));

        expect(selectedTitles()).toStrictEqual(["Select Job ad E"]);
    });

    it("selects the range with Shift+Space also when Shift is released before Space", async () => {
        const user = userEvent.setup();
        render(<JobAdsTable />);

        screen.getByRole("checkbox", { name: "Select Job ad B" }).focus();
        await user.keyboard(" ");
        screen.getByRole("checkbox", { name: "Select Job ad A" }).focus();
        await user.keyboard("{Shift>}[Space>]{/Shift}[/Space]");

        expect(selectedTitles()).toStrictEqual(["Select Job ad A", "Select Job ad B", "Select Job ad D"]);
    });
});
