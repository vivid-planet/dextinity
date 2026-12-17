import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ColumnFiltersState, createColumnHelper } from "@tanstack/react-table";
import { Fragment, useMemo, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { Button } from "../../../components/button/Button";
import { Chip } from "../../../components/chip/Chip";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { Menu } from "../../../components/menu/Menu";
import { MenuRadioGroup } from "../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../components/menu/MenuRadioItem";
import { StatusIndicator } from "../../../components/statusIndicator/StatusIndicator";
import { noTopBarDecorator } from "../../../storybook/noTopBarDecorator";
import { type JobAd, jobAds, type JobAdStatus } from "../../../storybook/patterns/jobAds";
import {
    PatternExample,
    PatternKeyboardShortcuts,
    PatternPage,
    PatternRules,
    PatternSection,
    PatternSteps,
    PatternUses,
} from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { keysByContent } from "../../../utils/keysByContent";

const statusFilters: { value: JobAdStatus | undefined; label: string }[] = [
    { value: undefined, label: "All" },
    { value: "published", label: "Published" },
    { value: "unpublished", label: "Unpublished" },
    { value: "archived", label: "Archived" },
];

const locations = ["Vienna", "Graz", "Salzburg"];

function Highlight({ text, query }: { text: string; query: string }) {
    if (query === "") {
        return text;
    }
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "i"));
    const partKeys = keysByContent(parts);
    return parts.map((part, index) =>
        part.toLowerCase() === query.toLowerCase() ? <mark key={partKeys[index]}>{part}</mark> : <Fragment key={partKeys[index]}>{part}</Fragment>,
    );
}

function SearchAndFilterExample() {
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [locationMenuOpen, setLocationMenuOpen] = useState(false);
    const columns = useMemo(() => {
        const columnHelper = createColumnHelper<DefaultTableFeatures, JobAd>();
        return columnHelper.columns([
            columnHelper.accessor("title", {
                header: "Title",
                minSize: 120,
                cell: ({ getValue }) => <Highlight text={getValue()} query={globalFilter} />,
            }),
            columnHelper.accessor("status", {
                header: "Status",
                size: 136,
                enableGlobalFilter: false,
                filterFn: "equals",
                cell: ({ getValue }) => <StatusIndicator status={getValue()} />,
            }),
            columnHelper.accessor("location", { header: "Location", enableGlobalFilter: false, filterFn: "equals" }),
        ]);
    }, [globalFilter]);
    const table = useTable({
        columns,
        data: jobAds,
        getRowId: (jobAd) => jobAd.id,
        initialState: { columnVisibility: { location: false } },
        state: { globalFilter, columnFilters },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
    });
    const statusColumn = table.getColumn("status");
    const locationColumn = table.getColumn("location");
    const location = locationColumn?.getFilterValue();

    function reset() {
        table.setGlobalFilter("");
        table.resetColumnFilters(true);
    }

    return (
        <PatternExample>
            <FilterBar searchValue={globalFilter} onSearchChange={(value) => table.setGlobalFilter(value)}>
                {statusFilters.map((filter) => (
                    <FilterChip
                        key={filter.label}
                        selected={statusColumn?.getFilterValue() === filter.value}
                        onClick={() => statusColumn?.setFilterValue(filter.value)}
                        count={
                            filter.value == null
                                ? statusColumn?.getFacetedRowModel().rows.length
                                : (statusColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                        }
                        startAdornment={filter.value == null ? undefined : <StatusIndicator status={filter.value} decorative />}
                    >
                        {filter.label}
                    </FilterChip>
                ))}
                <Menu
                    open={locationMenuOpen}
                    onOpenChange={setLocationMenuOpen}
                    trigger={
                        <FilterChip selected={false} hasMenu onClick={() => {}}>
                            More filters
                        </FilterChip>
                    }
                >
                    <MenuRadioGroup
                        value={typeof location === "string" ? location : ""}
                        onChange={(nextLocation) => {
                            locationColumn?.setFilterValue(nextLocation);
                            setLocationMenuOpen(false);
                        }}
                    >
                        {locations.map((name) => (
                            <MenuRadioItem key={name} value={name} label={`Location: ${name}`} />
                        ))}
                    </MenuRadioGroup>
                </Menu>
                {typeof location === "string" && (
                    <Chip
                        color="secondary"
                        onClear={() => locationColumn?.setFilterValue(undefined)}
                        clearLabel={`Remove filter Location: ${location}`}
                    >
                        {`Location: ${location}`}
                    </Chip>
                )}
            </FilterBar>
            <Table
                aria-label="Job ads"
                table={table}
                hideSkipLink
                emptyState={
                    <EmptyState
                        icon={<Icon name="search" />}
                        title={globalFilter === "" ? "No matches" : `No matches for “${globalFilter}”`}
                        description="Check the spelling or reset the filters."
                        actions={
                            <Button variant="outlined" color="secondary" size="small" onClick={reset}>
                                Reset filters
                            </Button>
                        }
                    />
                }
            />
        </PatternExample>
    );
}

function SearchAndFilterPage() {
    return (
        <PatternPage>
            <PatternSection title="Example" description="Live: search and filters work together; the counts in the chips follow the search.">
                <SearchAndFilterExample />
            </PatternSection>
            <PatternSteps
                steps={[
                    { title: "Search", description: "Field on the left, key /. Filters right away and highlights the matches." },
                    { title: "Filter by status", description: "Chips with counts, one active. The counts follow the search." },
                    { title: "More filters", description: "“More filters” opens a menu; active filters appear as chips with ×." },
                    { title: "No matches", description: "Empty state with “Reset filters”." },
                    { title: "Coming back", description: "Search and filters stay until they are cleared." },
                ]}
            />
            <PatternKeyboardShortcuts
                keyboardShortcuts={[
                    { keyboardShortcut: "/", description: "Jump into the search" },
                    { keyboardShortcut: "Escape", description: "Clear the search" },
                ]}
            />
            <PatternUses pages={["Form fields", "Selection & toggles", "Tables & paging", "Menus & messages"]} />
            <PatternRules
                dos={["Always offer the status filters Published, Unpublished and Archived.", "Filters apply right away, without “Apply”."]}
                donts={["Hiding archived items in “All” without saying so.", "Filters in a dialog."]}
            />
        </PatternPage>
    );
}

const meta = {
    title: "Patterns/Search & filter",
    decorators: [noTopBarDecorator, themeDecorator],
    parameters: {
        docs: {
            description: {
                component: "Narrow lists quickly. `FilterBar` holds the search and the filters; the list shows the matches or an `EmptyState`.",
            },
        },
    },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * **Rules**
 *
 * - Do: always offer the status filters Published, Unpublished and Archived; filters apply right away, without "Apply".
 * - Don't: hide archived items in "All" without saying so; put filters in a dialog.
 */
export const Default: Story = {
    render: () => <SearchAndFilterPage />,
    play: async ({ canvas }) => {
        const search = canvas.getByRole("searchbox", { name: "Search" });
        await userEvent.keyboard("/");
        await expect(search).toHaveFocus();
        await userEvent.type(search, "designer");
        const table = canvas.getByRole("table", { name: "Job ads" });
        await expect(within(table).getAllByRole("row")).toHaveLength(3);
        await expect(canvas.getByRole("button", { name: /^Published/ })).toHaveTextContent("1");

        await userEvent.click(canvas.getByRole("button", { name: /^Archived/ }));
        await expect(canvas.getByRole("heading", { name: "No matches for “designer”" })).toBeVisible();
        await userEvent.click(canvas.getByRole("button", { name: "Reset filters" }));
        await expect(search).toHaveValue("");
        await expect(within(canvas.getByRole("table", { name: "Job ads" })).getAllByRole("row")).toHaveLength(8);
    },
};

/**
 * “More filters” opens a menu; an active filter appears as a chip, and its × removes it.
 */
export const MoreFilters: Story = {
    render: () => <SearchAndFilterPage />,
    play: async ({ canvas, canvasElement }) => {
        await userEvent.click(canvas.getByRole("button", { name: "More filters" }));
        const body = within(canvasElement.ownerDocument.body);
        await userEvent.click(await body.findByRole("menuitemradio", { name: "Location: Graz" }));
        await waitFor(() => expect(within(canvas.getByRole("table", { name: "Job ads" })).getAllByRole("row")).toHaveLength(3));
        await userEvent.click(canvas.getByRole("button", { name: "Remove filter Location: Graz" }));
        await expect(within(canvas.getByRole("table", { name: "Job ads" })).getAllByRole("row")).toHaveLength(8);
    },
};
