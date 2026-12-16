import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ColumnFiltersState, createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { PageTypeShell, StructureFrame, StructureRegion } from "../../../storybook/pageTypes/PageTypeShell";
import { PatternLegend, PatternPage, PatternRules, PatternSection, PatternUses } from "../../../storybook/patterns/PatternPage";
import { themeDecorator } from "../../../storybook/themeDecorator";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { Button } from "../../button/Button";
import { Chip } from "../../chip/Chip";
import { EmptyState } from "../../emptyState/EmptyState";
import { Field } from "../../field/Field";
import { FilterBar } from "../../filterBar/FilterBar";
import { FilterChip } from "../../filterChip/FilterChip";
import { Icon } from "../../icon/Icon";
import { IconButton } from "../../iconButton/IconButton";
import { Input } from "../../input/Input";
import { PageHeader } from "../../pageHeader/PageHeader";
import { Panel } from "../../panel/Panel";
import { SegmentedControl } from "../../segmentedControl/SegmentedControl";
import { StatusIndicator } from "../../statusIndicator/StatusIndicator";
import { Switch } from "../../switch/Switch";
import { TableRowButton } from "../../table/TableRowButton";
import { Textarea } from "../../textarea/Textarea";
import { ListDetailLayout } from "../ListDetailLayout";
import styles from "./ListDetailLayout.stories.module.scss";

type RedirectType = "301" | "302";

interface Redirect {
    id: string;
    source: string;
    target: string;
    targetTitle?: string;
    type: RedirectType;
    automatic: boolean;
    active: boolean;
    comment: string;
}

const initialRedirects: Redirect[] = [
    {
        id: "r1",
        source: "/jobs",
        target: "/careers/open-positions",
        targetTitle: "Open positions",
        type: "301",
        automatic: true,
        active: true,
        comment: "Path changed",
    },
    {
        id: "r2",
        source: "/karriere",
        target: "/careers",
        targetTitle: "Careers",
        type: "301",
        automatic: false,
        active: true,
        comment: "Old German path",
    },
    {
        id: "r3",
        source: "/apply",
        target: "/careers/how-to-apply",
        targetTitle: "How to apply",
        type: "301",
        automatic: true,
        active: true,
        comment: "Path changed",
    },
    {
        id: "r4",
        source: "/summer-campaign",
        target: "https://campaign.example.com",
        type: "302",
        automatic: false,
        active: false,
        comment: "Campaign until August",
    },
    { id: "r5", source: "/team", target: "/about-us/team", targetTitle: "Team", type: "301", automatic: true, active: true, comment: "Page moved" },
    { id: "r6", source: "/privacy-policy", target: "/privacy", targetTitle: "Privacy", type: "301", automatic: false, active: true, comment: "" },
    {
        id: "r7",
        source: "/trainees",
        target: "/careers/trainees-2025",
        targetTitle: "Trainee program 2025",
        type: "301",
        automatic: true,
        active: false,
        comment: "Page archived",
    },
];

const statusFilters: { value: boolean | undefined; label: string }[] = [
    { value: undefined, label: "All" },
    { value: true, label: "Active" },
    { value: false, label: "Inactive" },
];

function RedirectForm({ redirect, onClose, onSave }: { redirect: Redirect; onClose: () => void; onSave: (redirect: Redirect) => void }) {
    const [draft, setDraft] = useState(redirect);
    return (
        <Panel
            title={redirect.source === "" ? "New redirect" : "Edit redirect"}
            actions={
                <IconButton color="secondary" aria-label="Close" variant="text" size="small" onClick={onClose}>
                    <Icon name="close" />
                </IconButton>
            }
        >
            <div className={styles.form}>
                <Field label="Source" required prefix="example.com">
                    <Input name="source" value={draft.source} onChange={(event) => setDraft({ ...draft, source: event.target.value })} />
                </Field>
                <Field label="Target" required description="A page path or an external URL.">
                    <Input name="target" value={draft.target} onChange={(event) => setDraft({ ...draft, target: event.target.value })} />
                </Field>
                <div className={styles.group} role="group" aria-labelledby="redirect-type-label">
                    <span id="redirect-type-label" className={styles.groupLabel}>
                        Type
                    </span>
                    <SegmentedControl
                        aria-label="Type"
                        value={draft.type}
                        onChange={(type) => setDraft({ ...draft, type })}
                        options={[
                            { value: "301", label: "Permanent · 301" },
                            { value: "302", label: "Temporary · 302" },
                        ]}
                    />
                </div>
                <Field label="Comment">
                    <Textarea
                        name="comment"
                        rows={2}
                        value={draft.comment}
                        onChange={(event) => setDraft({ ...draft, comment: event.target.value })}
                    />
                </Field>
                <Switch checked={draft.active} onChange={(active) => setDraft({ ...draft, active })}>
                    Active
                </Switch>
                <div className={styles.formActions}>
                    <Button variant="text" color="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button startIcon={<Icon name="check" />} onClick={() => onSave(draft)}>
                        Save
                    </Button>
                </div>
            </div>
        </Panel>
    );
}

function RedirectsPage({ initialOpenId }: { initialOpenId?: string }) {
    const [redirects, setRedirects] = useState(initialRedirects);
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [openId, setOpenId] = useState<string | undefined>(initialOpenId);
    const columns = useMemo(() => {
        const columnHelper = createColumnHelper<DefaultTableFeatures, Redirect>();
        return columnHelper.columns([
            columnHelper.accessor("source", {
                header: "Source",
                minSize: 160,
                cell: ({ row }) => (
                    <TableRowButton className={styles.source} onClick={() => setOpenId(row.id)}>
                        {row.original.source}
                    </TableRowButton>
                ),
            }),
            columnHelper.accessor("target", {
                header: "Target",
                minSize: 240,
                cell: ({ row }) => (
                    <span className={styles.target}>
                        <Icon name={row.original.targetTitle == null ? "window" : "file"} size="small" />
                        <span>
                            <b>{row.original.targetTitle ?? "External URL"}</b>
                            <span className={styles.mono}>{row.original.target}</span>
                        </span>
                    </span>
                ),
            }),
            columnHelper.accessor("type", {
                header: "Type",
                size: 80,
                enableGlobalFilter: false,
                cell: ({ getValue }) => <span className={styles.muted}>{getValue()}</span>,
            }),
            columnHelper.accessor("automatic", {
                header: "Origin",
                size: 130,
                enableGlobalFilter: false,
                cell: ({ getValue }) => (
                    <Chip size="small" color={getValue() ? "info" : "secondary"} variant={getValue() ? "contained" : "outlined"}>
                        {getValue() ? "Automatic" : "Manual"}
                    </Chip>
                ),
            }),
            columnHelper.accessor("active", {
                header: "Status",
                size: 120,
                enableGlobalFilter: false,
                filterFn: "equals",
                cell: ({ getValue }) => (
                    <StatusIndicator status={getValue() ? "published" : "unpublished"}>{getValue() ? "Active" : "Inactive"}</StatusIndicator>
                ),
            }),
        ]);
    }, []);
    const table = useTable({
        columns,
        data: redirects,
        getRowId: (redirect) => redirect.id,
        state: { globalFilter, columnFilters },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
    });
    const activeColumn = table.getColumn("active");
    const open = openId != null;
    const editing = openId === "new" ? undefined : redirects.find((redirect) => redirect.id === openId);
    const blank: Redirect = { id: "new", source: "", target: "", type: "301", automatic: false, active: true, comment: "" };

    return (
        <ListDetailLayout
            open={open}
            onOpenChange={(nextOpen) => !nextOpen && setOpenId(undefined)}
            sidePanelLabel={editing == null ? "New redirect" : `Edit redirect ${editing.source}`}
            header={
                <PageHeader
                    eyebrow="Website"
                    title="Redirects"
                    subtitle={`${redirects.length} redirects in Austria · German`}
                    primaryAction={{ label: "New redirect", icon: <Icon name="plus" />, onClick: () => setOpenId("new") }}
                />
            }
            toolbar={
                <FilterBar searchValue={globalFilter} onSearchChange={(value) => table.setGlobalFilter(value)} resultCount={table.getRowCount()}>
                    {statusFilters.map((filter) => (
                        <FilterChip
                            key={filter.label}
                            selected={activeColumn?.getFilterValue() === filter.value}
                            onClick={() => activeColumn?.setFilterValue(filter.value)}
                            count={
                                filter.value == null
                                    ? activeColumn?.getFacetedRowModel().rows.length
                                    : (activeColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                            }
                            startAdornment={
                                filter.value == null ? undefined : <StatusIndicator status={filter.value ? "published" : "unpublished"} decorative />
                            }
                        >
                            {filter.label}
                        </FilterChip>
                    ))}
                </FilterBar>
            }
            sidePanel={
                open && (
                    <RedirectForm
                        key={openId}
                        redirect={editing ?? blank}
                        onClose={() => setOpenId(undefined)}
                        onSave={(saved) => {
                            setRedirects((current) =>
                                saved.id === "new"
                                    ? [{ ...saved, id: `r${current.length + 1}` }, ...current]
                                    : current.map((item) => (item.id === saved.id ? saved : item)),
                            );
                            setOpenId(undefined);
                        }}
                    />
                )
            }
        >
            <Table
                table={table}
                aria-label="Redirects"
                getRowProps={(row) => (row.id === openId ? { selected: true, "aria-current": true } : {})}
                emptyState={
                    <EmptyState icon={<Icon name="search" />} title="No matching redirects" description="Change the search or the status filter." />
                }
            />
        </ListDetailLayout>
    );
}

const meta = {
    component: ListDetailLayout,
    title: "Page types/List + side panel",
    decorators: [themeDecorator],
    parameters: {
        layout: "fullscreen",
        docs: {
            description: {
                component:
                    "Short records edited next to the list. The page header and the toolbar are as on the list; a click on a row opens the side panel and the list stays visible. The side panel is a form with save; Escape closes it. Made for records with few fields, such as redirects — assets additionally have their own detail page with image, focal point, crops, and info.",
            },
            story: { inline: false, height: "960px" },
        },
    },
    args: {
        header: null,
        children: null,
        sidePanel: null,
        sidePanelLabel: "Edit redirect",
        open: true,
        onOpenChange: () => undefined,
    },
    argTypes: {
        header: { control: false },
        toolbar: { control: false },
        children: { control: false },
        sidePanel: { control: false },
        className: { control: false },
        slotProps: { control: false },
    },
} satisfies Meta<typeof ListDetailLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The redirects of the career portal inside the app frame, with one redirect open in the side panel.
 *
 * **Rules**
 *
 * - Do: use it for records with few fields; the row being edited stays visible in the list.
 * - Don't: use the side panel for long forms — use an edit page instead.
 */
export const Default: Story = {
    render: () => (
        <PageTypeShell currentId="redirects">
            <RedirectsPage initialOpenId="r2" />
        </PageTypeShell>
    ),
};

/**
 * Escape in the side panel closes it, and the focus returns to the row that opened it, so keyboard users continue in the list.
 */
export const CloseWithEscape: Story = {
    render: () => (
        <PageTypeShell currentId="redirects">
            <RedirectsPage initialOpenId="r2" />
        </PageTypeShell>
    ),
    play: async ({ canvas }) => {
        const panel = canvas.getByRole("complementary", { name: "Edit redirect /karriere" });
        await userEvent.click(within(panel).getByRole("textbox", { name: /Comment/ }));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(canvas.queryByRole("complementary", { name: /redirect/ })).toBeNull());

        const row = within(canvas.getByRole("table", { name: "Redirects" }))
            .getByText("/karriere")
            .closest("tr");
        await userEvent.click(within(canvas.getByRole("table", { name: "Redirects" })).getByText("/karriere"));
        const reopened = canvas.getByRole("complementary", { name: "Edit redirect /karriere" });
        await expect(reopened).toBeVisible();

        await userEvent.click(within(reopened).getByRole("textbox", { name: /Comment/ }));
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(row).toContainElement(document.activeElement as HTMLElement));
    },
};

/**
 * Without an open record, the list takes the full width.
 */
export const Closed: Story = {
    render: () => (
        <PageTypeShell currentId="redirects">
            <RedirectsPage />
        </PageTypeShell>
    ),
};

/**
 * The regions of the page and the draft's rules.
 */
export const Structure: Story = {
    parameters: { layout: "padded", docs: { story: { inline: true } } },
    render: () => (
        <PatternPage>
            <PatternSection
                title="Structure"
                description="A list with a side panel. Assets additionally have their own detail page (image, focal point, crops, info)."
            >
                <div className={styles.structure}>
                    <StructureFrame>
                        <ListDetailLayout
                            className={styles.structureLayout}
                            open
                            onOpenChange={() => undefined}
                            sidePanelLabel="Side panel"
                            header={<StructureRegion number={1} label="Page header" variant="dashed" />}
                            toolbar={<StructureRegion number={2} label="Search · filter" />}
                            sidePanel={<StructureRegion number={4} label="Side panel: edit" variant="accent" className={styles.structurePanel} />}
                        >
                            <StructureRegion number={3} label="List" className={styles.structureList} />
                        </ListDetailLayout>
                    </StructureFrame>
                    <PatternLegend
                        items={[
                            { title: "Page header", description: "As on the list." },
                            { title: "Toolbar", description: "Search, status, kind." },
                            { title: "List", description: "A click opens the panel; the list stays visible." },
                            { title: "Side panel", description: "Form with save; Escape closes it. For short records such as redirects." },
                        ]}
                    />
                </div>
            </PatternSection>
            <PatternUses pages={["Tables & paging", "Modals & overlays", "Form fields"]} />
            <PatternRules
                dos={["For records with few fields.", "The selection in the list marks the row of the panel."]}
                donts={["A side panel for long forms – use an edit page then."]}
            />
        </PatternPage>
    ),
};
