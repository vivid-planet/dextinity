import { cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MenuItem } from "../../menu/MenuItem";
import { TableActionsCell } from "../TableActionsCell";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import { TableRowButton } from "../TableRowButton";
import { TableRowLink } from "../TableRowLink";

afterEach(cleanup);

const columnWidths: TableColumnWidth[] = [{}];

describe("TableRoot", () => {
    it("renders the contract classes of the table parts", () => {
        const { container } = render(
            <TableRoot
                aria-label="Job ads"
                columnWidths={columnWidths}
                toolbar="24 job ads"
                slotProps={{ scrollerFrame: { id: "scrollerFrame" }, scroller: { id: "scroller" } }}
            >
                <TableHeader>
                    <TableHeaderCell onSort={() => {}} slotProps={{ sortIcon: { name: "arrow-up", id: "sortIcon" } }}>
                        Title
                    </TableHeaderCell>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                        <TableActionsCell label="Actions for Senior UX Designer" open={false} onOpenChange={vi.fn()}>
                            <MenuItem label="Edit" />
                        </TableActionsCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>
                            <TableRowLink href="/job-ads/2">Frontend Developer</TableRowLink>
                        </TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>
                            <TableRowButton onClick={() => {}}>Product Owner CMS</TableRowButton>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(container.firstElementChild).toHaveClass("dextinityTableRoot");
        expect(screen.getByText("24 job ads")).toHaveClass("dextinityTableRoot__toolbar");
        expect(document.getElementById("scrollerFrame")).toHaveClass("dextinityTableRoot__scrollerFrame");
        expect(document.getElementById("scroller")).toHaveClass("dextinityTableRoot__scroller");
        expect(screen.getByRole("table")).toHaveClass("dextinityTableRoot__table");
        expect(screen.getAllByRole("rowgroup")[0]).toHaveClass("dextinityTableHeader");
        expect(screen.getAllByRole("row")[0]).toHaveClass("dextinityTableHeader__row");
        expect(screen.getByRole("columnheader", { name: "Title" })).toHaveClass("dextinityTableHeaderCell");
        expect(screen.getByRole("button", { name: "Title" })).toHaveClass("dextinityTableHeaderCell__sortButton");
        expect(document.getElementById("sortIcon")).toHaveClass("dextinityTableHeaderCell__sortIcon");
        expect(screen.getAllByRole("rowgroup")[1]).toHaveClass("dextinityTableBody");
        expect(screen.getAllByRole("row")[1]).toHaveClass("dextinityTableRow");
        expect(screen.getByRole("cell", { name: "Senior UX Designer" })).toHaveClass("dextinityTableCell");
        expect(screen.getByRole("link", { name: "Frontend Developer" })).toHaveClass("dextinityTableRowLink");
        expect(screen.getByRole("button", { name: "Product Owner CMS" })).toHaveClass("dextinityTableRowButton");
        expect(screen.getAllByRole("cell")[1]).toHaveClass("dextinityTableActionsCell");
        expect(screen.getByRole("button", { name: "Actions for Senior UX Designer" })).toHaveClass("dextinityTableActionsCell__trigger");
        expect(screen.getByRole("link", { name: "Skip table" })).toHaveClass("dextinityTableRoot__skipLink");
        expect(screen.getByRole("group", { name: "End of table" })).toHaveClass("dextinityTableRoot__skipTarget");
    });

    it("emits the alignment and sorting of a header cell and the alignment of a cell", () => {
        render(
            <TableRoot aria-label="Job ads" columnWidths={[{}, {}]}>
                <TableHeader>
                    <TableHeaderCell sort="ascending">Title</TableHeaderCell>
                    <TableHeaderCell align="end" sort="descending" onSort={() => {}}>
                        Applicants
                    </TableHeaderCell>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                        <TableCell align="end">12</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        const title = screen.getByRole("columnheader", { name: "Title" });
        expect(title).not.toHaveAttribute("data-sortable");
        expect(title).toHaveAttribute("data-sort", "none");
        const applicants = screen.getByRole("columnheader", { name: "Applicants" });
        expect(applicants).toHaveAttribute("data-align", "end");
        expect(applicants).toHaveAttribute("data-sortable", "");
        expect(applicants).toHaveAttribute("data-sort", "descending");
        expect(screen.getByRole("cell", { name: "12" })).toHaveAttribute("data-align", "end");
    });

    it("emits data-selected on a selected row only", () => {
        render(
            <TableRoot aria-label="Job ads" columnWidths={columnWidths}>
                <TableBody>
                    <TableRow selected>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                    <TableRow selected={false}>
                        <TableCell>Frontend Developer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        const [selectedRow, otherRow] = screen.getAllByRole("row");
        expect(selectedRow).toHaveAttribute("data-selected", "");
        expect(otherRow).not.toHaveAttribute("data-selected");
    });

    it("emits data-droptarget on a drop target row only", () => {
        render(
            <TableRoot aria-label="Files" columnWidths={columnWidths}>
                <TableBody>
                    <TableRow dropTarget>
                        <TableCell>Campaigns</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>hero.jpg</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        const [targetRow, otherRow] = screen.getAllByRole("row");
        expect(targetRow).toHaveAttribute("data-droptarget", "");
        expect(otherRow).not.toHaveAttribute("data-droptarget");
    });

    it("passes the table attributes to the table, not to the root", () => {
        const { container } = render(
            <TableRoot aria-label="Job ads" columnWidths={columnWidths} summary="Open job ads">
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(screen.getByRole("table", { name: "Job ads" })).toHaveAttribute("summary", "Open job ads");
        expect(container.firstElementChild).not.toHaveAttribute("summary");
    });

    it("sets both the forwarded ref and the slot ref of the table", () => {
        const ref = createRef<HTMLTableElement>();
        const slotRef = createRef<HTMLTableElement>();
        render(
            <TableRoot ref={ref} aria-label="Job ads" columnWidths={columnWidths} slotProps={{ table: { ref: slotRef } }}>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(ref.current).toBe(screen.getByRole("table"));
        expect(slotRef.current).toBe(screen.getByRole("table"));
    });

    it.each([
        { slot: "root", className: "dextinityTableRoot" },
        { slot: "toolbar", className: "dextinityTableRoot__toolbar" },
        { slot: "footer", className: "dextinityTableRoot__footer" },
        { slot: "scroller", className: "dextinityTableRoot__scroller" },
        { slot: "skipTarget", className: "dextinityTableRoot__skipTarget" },
    ] as const)("passes the slot ref of $slot to its element", ({ slot, className }) => {
        const ref = createRef<HTMLElement>();
        render(
            <TableRoot aria-label="Job ads" columnWidths={columnWidths} toolbar="24 job ads" footer="Page 1 of 3" slotProps={{ [slot]: { ref } }}>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(ref.current).toHaveClass(className);
    });

    it("renders no toolbar for a sticky toolbar without content", () => {
        const { container } = render(
            <TableRoot aria-label="Job ads" columnWidths={columnWidths} toolbar={false} stickyToolbar>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(container.querySelector(".dextinityTableRoot__toolbar")).toBeNull();
    });

    it("warns in development when the table has no name", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(
            <TableRoot columnWidths={columnWidths}>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(warn).toHaveBeenCalledWith(expect.stringContaining("aria-label"));
        warn.mockRestore();
    });

    it("doesn't warn when the table slot names the table", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        render(
            <TableRoot columnWidths={columnWidths} slotProps={{ table: { "aria-label": "Job ads" } }}>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(warn).not.toHaveBeenCalled();
        warn.mockRestore();
    });

    it("renders no skip link with hideSkipLink", () => {
        render(
            <TableRoot aria-label="Job ads" columnWidths={columnWidths} hideSkipLink>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>,
        );

        expect(screen.queryByRole("link", { name: "Skip table" })).not.toBeInTheDocument();
        expect(screen.queryByRole("group", { name: "End of table" })).not.toBeInTheDocument();
    });
});
