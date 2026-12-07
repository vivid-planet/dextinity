import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { systemColor } from "../../../storybook/systemColor";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Button } from "../../button/Button";
import { Checkbox } from "../../checkbox/Checkbox";
import { Link } from "../../link/Link";
import { Pagination } from "../../pagination/Pagination";
import { Panel } from "../../panel/Panel";
import { Select } from "../../select/Select";
import { TableBody } from "../TableBody";
import { TableCell } from "../TableCell";
import { TableHeader } from "../TableHeader";
import { TableHeaderCell } from "../TableHeaderCell";
import { type TableColumnWidth, TableRoot } from "../TableRoot";
import { TableRow } from "../TableRow";
import { TableRowLink } from "../TableRowLink";
import horizontalScrollStyles from "./horizontalScroll.module.scss";
import scrollContainerStyles from "./scrollContainer.module.scss";

const columnWidths: TableColumnWidth[] = [{ minWidth: 200 }, { width: 140 }, { width: 120 }];

const jobAds = [
    { id: "1", title: "Senior UX Designer", location: "Vienna", applicants: 12 },
    { id: "2", title: "Frontend Developer", location: "Graz", applicants: 31 },
    { id: "3", title: "Product Owner CMS", location: "Linz", applicants: 4 },
    { id: "4", title: "DevOps Engineer", location: "Remote", applicants: 18 },
] as const;

const manyJobAds = Array.from({ length: 24 }, (_, index) => ({ ...jobAds[index % jobAds.length], id: String(index + 1) }));

const statusOptions = [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
];

const meta = {
    component: TableRoot,
    title: "Building blocks/Tables & paging/TableRoot",
    decorators: [noTopBarDecorator, themeDecorator],
    args: { "aria-label": "Job ads", columnWidths, children: null },
    argTypes: {
        columnWidths: { control: false },
        children: { control: false },
        toolbar: { control: false },
        footer: { control: false },
        disableStickyHeader: { control: "boolean" },
        stickyToolbar: { control: "boolean" },
        labels: { control: false },
        className: { control: false },
        style: { control: false },
        slotProps: { control: false },
    },
    render: (args) => (
        <Panel>
            <TableRoot {...args}>
                <TableHeader>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    <TableRow>
                        <TableCell>Senior UX Designer</TableCell>
                        <TableCell>Vienna</TableCell>
                        <TableCell align="end">12</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Frontend Developer</TableCell>
                        <TableCell>Graz</TableCell>
                        <TableCell align="end">31</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell>Product Owner CMS</TableCell>
                        <TableCell>Linz</TableCell>
                        <TableCell align="end">4</TableCell>
                    </TableRow>
                </TableBody>
            </TableRoot>
        </Panel>
    ),
} satisfies Meta<typeof TableRoot>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The table has no frame of its own and sits in a `Panel`.
 */
export const Default: Story = {
    tags: ["forced-colors"],
    play: async ({ canvas }) => {
        if (window.matchMedia("(forced-colors: active)").matches) {
            await expect(getComputedStyle(canvas.getByRole("columnheader", { name: "Title" })).borderBottomStyle).toBe("solid");
        }
    },
};

/**
 * When every column has a width, the table is only as wide as its columns.
 */
export const FixedColumnWidths: Story = {
    args: { columnWidths: [{ width: 240 }, { width: 140 }, { width: 120 }] },
    play: async ({ canvas }) => {
        const widths = ["Title", "Location", "Applicants"].map((name) =>
            Math.round(canvas.getByRole("columnheader", { name }).getBoundingClientRect().width),
        );
        await expect(widths).toStrictEqual([240, 140, 120]);
    },
};

export const HorizontalScroll: Story = {
    tags: ["forced-colors"],
    render: (args) => (
        <div className={horizontalScrollStyles.narrow}>
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        <TableRow>
                            <TableCell>Senior UX Designer</TableCell>
                            <TableCell>Vienna</TableCell>
                            <TableCell align="end">12</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell>Frontend Developer</TableCell>
                            <TableCell>Graz</TableCell>
                            <TableCell align="end">31</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell>Product Owner CMS</TableCell>
                            <TableCell>Linz</TableCell>
                            <TableCell align="end">4</TableCell>
                        </TableRow>
                    </TableBody>
                </TableRoot>
            </Panel>
        </div>
    ),
    play: async ({ canvas, canvasElement, step }) => {
        const region = await canvas.findByRole("region", { name: "Job ads" });

        await step("The Title column is at least as wide as its minWidth", async () => {
            await expect(Math.round(canvas.getByRole("columnheader", { name: "Title" }).getBoundingClientRect().width)).toBeGreaterThanOrEqual(200);
        });

        await step("The table scrolls sideways", async () => {
            const scroller = canvasElement.querySelector(".dextinityTableRoot__scroller");
            scroller?.scrollTo({ left: scroller.scrollWidth });
            await expect(scroller?.scrollLeft).toBeGreaterThan(0);
        });

        await step("The scrolling area takes keyboard focus after the skip link", async () => {
            await userEvent.tab();
            await expect(canvas.getByRole("link", { name: "Skip table" })).toHaveFocus();
            await userEvent.tab();
            await expect(region).toHaveFocus();
            if (window.matchMedia("(forced-colors: active)").matches && region.parentElement != null) {
                await expect(getComputedStyle(region.parentElement, "::after").outlineStyle).toBe("solid");
            }
        });
    },
};

/**
 * The header stays at the top while the page scrolls past the table.
 */
export const StickyHeader: Story = {
    args: { columnWidths: [{ width: 64 }, ...columnWidths] },
    render: (args) => (
        <Panel>
            <TableRoot {...args}>
                <TableHeader>
                    <TableHeaderCell align="end">#</TableHeaderCell>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    {manyJobAds.map((jobAd) => (
                        <TableRow key={jobAd.id}>
                            <TableCell align="end">{jobAd.id}</TableCell>
                            <TableCell>
                                <Link href={`#job-ad-${jobAd.id}`}>{jobAd.title}</Link>
                            </TableCell>
                            <TableCell>{jobAd.location}</TableCell>
                            <TableCell align="end">{jobAd.applicants}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </TableRoot>
        </Panel>
    ),
    play: async ({ canvas }) => {
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(header.getBoundingClientRect().top).toBeCloseTo(stickyOffset, 0));
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

/**
 * A `TableRowLink` in the title cell opens the job ad on a click anywhere in its row. The checkboxes and status selects stay clickable. Use a
 * `TableRowButton` instead when the item opens without a page, e.g. in a `Drawer`.
 */
export const RowLinks: Story = {
    args: { columnWidths: [{ width: 48 }, { minWidth: 200 }, { width: 160 }, { width: 140 }, { width: 120 }] },
    render: function Render(args) {
        const [selectedIds, setSelectedIds] = useState<string[]>(["2"]);
        const [statuses, setStatuses] = useState<Record<string, string | null>>({});
        return (
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell>
                            <Checkbox
                                aria-label="Select all"
                                checked={selectedIds.length === jobAds.length}
                                indeterminate={selectedIds.length > 0 && selectedIds.length < jobAds.length}
                                onChange={(checked) => setSelectedIds(checked ? jobAds.map((jobAd) => jobAd.id) : [])}
                            />
                        </TableHeaderCell>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {jobAds.map((jobAd) => (
                            <TableRow key={jobAd.id} selected={selectedIds.includes(jobAd.id)}>
                                <TableCell>
                                    <Checkbox
                                        aria-label={`Select ${jobAd.title}`}
                                        checked={selectedIds.includes(jobAd.id)}
                                        onChange={(checked) =>
                                            setSelectedIds(checked ? [...selectedIds, jobAd.id] : selectedIds.filter((id) => id !== jobAd.id))
                                        }
                                    />
                                </TableCell>
                                <TableCell>
                                    <TableRowLink href={`#job-ad-${jobAd.id}`}>{jobAd.title}</TableRowLink>
                                </TableCell>
                                <TableCell>
                                    <Select
                                        aria-label={`Status of ${jobAd.title}`}
                                        name={`status-${jobAd.id}`}
                                        options={statusOptions}
                                        value={statuses[jobAd.id] ?? "draft"}
                                        onChange={(status) => setStatuses({ ...statuses, [jobAd.id]: status })}
                                    />
                                </TableCell>
                                <TableCell>{jobAd.location}</TableCell>
                                <TableCell align="end">{jobAd.applicants}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
};

export const ScrollContainer: Story = {
    render: (args) => (
        <Panel title="Job ads" slotProps={{ body: { className: scrollContainerStyles.scrollContainer } }}>
            <TableRoot {...args}>
                <TableHeader>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    {manyJobAds.map((jobAd) => (
                        <TableRow key={jobAd.id}>
                            <TableCell>{jobAd.title}</TableCell>
                            <TableCell>{jobAd.location}</TableCell>
                            <TableCell align="end">{jobAd.applicants}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </TableRoot>
        </Panel>
    ),
};

export const StickyToolbar: Story = {
    args: { stickyToolbar: true, columnWidths: [{ width: 64 }, ...columnWidths] },
    render: (args) => (
        <Panel>
            <TableRoot {...args} toolbar="24 job ads">
                <TableHeader>
                    <TableHeaderCell align="end">#</TableHeaderCell>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    {manyJobAds.map((jobAd) => (
                        <TableRow key={jobAd.id}>
                            <TableCell align="end">{jobAd.id}</TableCell>
                            <TableCell>{jobAd.title}</TableCell>
                            <TableCell>{jobAd.location}</TableCell>
                            <TableCell align="end">{jobAd.applicants}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </TableRoot>
        </Panel>
    ),
    play: async ({ canvas }) => {
        const toolbar = canvas.getByText("24 job ads");
        const header = canvas.getByRole("columnheader", { name: "Title" });
        const stickyOffset = parseFloat(getComputedStyle(header).getPropertyValue("--dextinity-table-root-sticky-offset"));
        try {
            window.scrollTo({ top: window.scrollY + header.getBoundingClientRect().top + 600, behavior: "instant" });
            await waitFor(() => expect(toolbar.getBoundingClientRect().top).toBeCloseTo(stickyOffset, 0));
            await expect(header.getBoundingClientRect().top).toBeCloseTo(toolbar.getBoundingClientRect().bottom, 0);
        } finally {
            window.scrollTo({ top: 0, behavior: "instant" });
        }
    },
};

export const Footer: Story = {
    render: function Render(args) {
        const [page, setPage] = useState(1);
        return (
            <Panel>
                <TableRoot {...args} footer={<Pagination page={page} pageSize={3} total={24} onPageChange={setPage} />}>
                    <TableHeader>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {manyJobAds.slice((page - 1) * 3, page * 3).map((jobAd) => (
                            <TableRow key={jobAd.id}>
                                <TableCell>{jobAd.title}</TableCell>
                                <TableCell>{jobAd.location}</TableCell>
                                <TableCell align="end">{jobAd.applicants}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
};

/**
 * Press Tab to show the skip link, then Enter to move focus past the rows. The next tab stop is the button in the footer.
 */
export const SkipLink: Story = {
    tags: ["forced-colors"],
    args: { labels: { skipTable: "Skip job ads", tableEnd: "End of job ads" } },
    render: (args) => (
        <Panel>
            <TableRoot
                {...args}
                footer={
                    <Button variant="outlined" color="secondary" size="small">
                        Load more
                    </Button>
                }
            >
                <TableHeader>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Location</TableHeaderCell>
                    <TableHeaderCell align="end">Applicants</TableHeaderCell>
                </TableHeader>
                <TableBody>
                    {manyJobAds.map((jobAd) => (
                        <TableRow key={jobAd.id}>
                            <TableCell>
                                <Link href={`#job-ad-${jobAd.id}`}>{jobAd.title}</Link>
                            </TableCell>
                            <TableCell>{jobAd.location}</TableCell>
                            <TableCell align="end">{jobAd.applicants}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </TableRoot>
        </Panel>
    ),
    play: async ({ canvas, step }) => {
        const skipLink = canvas.getByRole("link", { name: "Skip job ads" });

        await step("The skip link is the first tab stop and shows while it has focus", async () => {
            await userEvent.tab();
            await expect(skipLink).toHaveFocus();
            const { left, top, width, height } = skipLink.getBoundingClientRect();
            await expect(skipLink.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(true);
            if (window.matchMedia("(forced-colors: active)").matches) {
                await expect(getComputedStyle(skipLink).outlineStyle).toBe("solid");
            }
        });

        await step("Enter moves focus past the table, so the next tab stop follows the table", async () => {
            await userEvent.keyboard("{Enter}");
            await expect(canvas.getByRole("group", { name: "End of job ads" })).toHaveFocus();
            await userEvent.tab();
            await expect(canvas.getByRole("button", { name: "Load more" })).toHaveFocus();
        });
    },
};

/**
 * Set `selected` on the rows whose checkbox is checked.
 */
export const Selection: Story = {
    tags: ["forced-colors"],
    args: { columnWidths: [{ width: 48 }, ...columnWidths] },
    render: function Render(args) {
        const [selectedIds, setSelectedIds] = useState<string[]>(["2", "3"]);
        const allSelected = selectedIds.length === jobAds.length;
        return (
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell>
                            <Checkbox
                                aria-label="Select all job ads"
                                checked={allSelected}
                                indeterminate={selectedIds.length > 0 && !allSelected}
                                onChange={(checked) => setSelectedIds(checked ? jobAds.map((jobAd) => jobAd.id) : [])}
                            />
                        </TableHeaderCell>
                        <TableHeaderCell>Title</TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end">Applicants</TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {jobAds.map((jobAd) => {
                            const selected = selectedIds.includes(jobAd.id);
                            return (
                                <TableRow key={jobAd.id} selected={selected}>
                                    <TableCell>
                                        <Checkbox
                                            aria-label={`Select ${jobAd.title}`}
                                            checked={selected}
                                            onChange={(checked) =>
                                                setSelectedIds(checked ? [...selectedIds, jobAd.id] : selectedIds.filter((id) => id !== jobAd.id))
                                            }
                                        />
                                    </TableCell>
                                    <TableCell>{jobAd.title}</TableCell>
                                    <TableCell>{jobAd.location}</TableCell>
                                    <TableCell align="end">{jobAd.applicants}</TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
    play: async ({ canvas }) => {
        if (window.matchMedia("(forced-colors: active)").matches) {
            const highlight = systemColor("Highlight");
            await expect(getComputedStyle(canvas.getByRole("cell", { name: "Frontend Developer" })).backgroundColor).toBe(highlight);
            await expect(getComputedStyle(canvas.getByRole("cell", { name: "Senior UX Designer" })).backgroundColor).not.toBe(highlight);
        }
    },
};

/**
 * A click on the title of a sortable column sorts the rows by it. The table decides the order, here ascending, descending, then
 * unsorted.
 */
export const Sorting: Story = {
    tags: ["forced-colors"],
    render: function Render(args) {
        const [sorting, setSorting] = useState<{ column: "title" | "applicants"; order: "ascending" | "descending" } | null>({
            column: "applicants",
            order: "descending",
        });
        const sortBy = (column: "title" | "applicants") =>
            setSorting((current) => {
                if (current?.column !== column) {
                    return { column, order: "ascending" };
                }
                return current.order === "ascending" ? { column, order: "descending" } : null;
            });
        const sortOf = (column: "title" | "applicants") => (sorting?.column === column ? sorting.order : "none");
        const sortedJobAds = [...jobAds].sort((first, second) => {
            if (sorting == null) {
                return 0;
            }
            const difference = sorting.column === "title" ? first.title.localeCompare(second.title) : first.applicants - second.applicants;
            return sorting.order === "ascending" ? difference : -difference;
        });

        return (
            <Panel>
                <TableRoot {...args}>
                    <TableHeader>
                        <TableHeaderCell sort={sortOf("title")} onSort={() => sortBy("title")}>
                            Title
                        </TableHeaderCell>
                        <TableHeaderCell>Location</TableHeaderCell>
                        <TableHeaderCell align="end" sort={sortOf("applicants")} onSort={() => sortBy("applicants")}>
                            Applicants
                        </TableHeaderCell>
                    </TableHeader>
                    <TableBody>
                        {sortedJobAds.map((jobAd) => (
                            <TableRow key={jobAd.id}>
                                <TableCell>{jobAd.title}</TableCell>
                                <TableCell>{jobAd.location}</TableCell>
                                <TableCell align="end">{jobAd.applicants}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </TableRoot>
            </Panel>
        );
    },
    play: async ({ canvas, step }) => {
        const title = canvas.getByRole("columnheader", { name: "Title" });
        const applicants = canvas.getByRole("columnheader", { name: "Applicants" });

        await step("Only the sorted column tells screen readers its order", async () => {
            await expect(title).not.toHaveAttribute("aria-sort");
            await expect(applicants).toHaveAttribute("aria-sort", "descending");
            await expect(canvas.getByRole("columnheader", { name: "Location" })).not.toHaveAttribute("aria-sort");
        });

        await step("The title of a column without onSort is no button", async () => {
            await expect(canvas.queryByRole("button", { name: "Location" })).not.toBeInTheDocument();
        });

        await step("Enter on a focused title sorts by its column", async () => {
            await userEvent.tab();
            await userEvent.tab();
            await expect(canvas.getByRole("button", { name: "Title" })).toHaveFocus();
            await userEvent.keyboard("{Enter}");
            await expect(title).toHaveAttribute("aria-sort", "ascending");
        });

        await step("With forced colors, the focused title has an outline", async () => {
            if (window.matchMedia("(forced-colors: active)").matches) {
                await expect(getComputedStyle(canvas.getByRole("button", { name: "Title" })).outlineStyle).toBe("solid");
            }
        });
    },
};
