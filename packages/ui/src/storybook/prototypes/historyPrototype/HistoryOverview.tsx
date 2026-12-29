import { createColumnHelper } from "@tanstack/react-table";
import { useMemo } from "react";

import { Avatar } from "../../../components/avatar/Avatar";
import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { FilterChip } from "../../../components/filterChip/FilterChip";
import { Icon } from "../../../components/icon/Icon";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { TableRowLink } from "../../../components/table/TableRowLink";
import { Table } from "../../../table/table/Table";
import { type DefaultTableFeatures, useTable } from "../../../table/table/useTable";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { applyScenario, getCopyId, getOriginalId, lengthen, ScenarioContent, useScenario } from "../../scenario";
import { formatDay, formatTime, getDaysAgo, type HistoryEntry } from "./changeHistory";
import { AssistantHint, ChangeTypeChip, NoChanges } from "./ChangeTimeline";
import { FilterMenuChip } from "./FilterMenuChip";
import { useHistory } from "./HistoryContext";
import { type ChangeType, type HistoryItem, itemTypeLabels } from "./historyData";
import styles from "./historyPrototype.module.scss";
import { ValueDiff } from "./ValueDiff";

interface HistoryRow {
    entry: HistoryEntry;
    item: HistoryItem;
    name: string;
    typeLabel: string;
}

const typeFilters: { value: ChangeType | undefined; label: string; icon?: "plus" | "edit" | "trash" }[] = [
    { value: undefined, label: "All" },
    { value: "created", label: "Created", icon: "plus" },
    { value: "changed", label: "Changed", icon: "edit" },
    { value: "deleted", label: "Deleted", icon: "trash" },
];

// How many days before today the period starts
const periods = [
    { value: "0", label: "Today" },
    { value: "6", label: "Last 7 days" },
    { value: "29", label: "Last 30 days" },
];

function createRow(entry: HistoryEntry, item: HistoryItem): HistoryRow {
    return {
        entry,
        item,
        name: entry.variant ?? item.name,
        typeLabel: entry.variant != null ? `Variant of ${item.name}` : itemTypeLabels[item.type],
    };
}

function ItemCell({ row: { entry, item, name, typeLabel } }: { row: HistoryRow }) {
    const { setMarkedEntryId } = useHistory();
    return (
        <span className={styles.itemCell}>
            <TableRowLink href={`#history/${item.id}`} onClick={() => setMarkedEntryId(getOriginalId(entry.id))} className={styles.itemName}>
                {name}
            </TableRowLink>
            <span className={styles.secondLine}>{typeLabel}</span>
        </span>
    );
}

function ChangeCell({ entry }: { entry: HistoryEntry }) {
    if (entry.type !== "changed") {
        return <ChangeTypeChip type={entry.type} />;
    }
    const [field] = entry.fields;
    const isShort = entry.fields.length === 1 && (field.before ?? "").length + (field.after ?? "").length <= 60;
    return (
        <span className={styles.changeCell}>
            <span>{entry.fields.length > 0 ? entry.fields.map((change) => change.field).join(", ") : "No difference in the end"}</span>
            {isShort && (
                <span className={styles.changePreview}>
                    <ValueDiff change={field} />
                </span>
            )}
            {entry.saves.length > 1 && <span className={styles.secondLine}>{entry.saves.length} saves</span>}
        </span>
    );
}

function PersonCell({ entry }: { entry: HistoryEntry }) {
    const [first, ...others] = entry.people;
    return (
        <span className={styles.personCell}>
            <Avatar name={first} size="small" tooltip={false} aria-hidden />
            <span className={styles.itemCell}>
                <span>{others.length > 0 ? entry.people.join(", ") : first}</span>
                {entry.channel === "assistant" && <AssistantHint />}
            </span>
        </span>
    );
}

const columnHelper = createColumnHelper<DefaultTableFeatures, HistoryRow>();
const columns = columnHelper.columns([
    columnHelper.accessor((row) => `${row.name} ${row.typeLabel}`, {
        id: "item",
        header: "Item",
        minSize: 200,
        cell: ({ row }) => <ItemCell row={row.original} />,
    }),
    columnHelper.accessor((row) => row.entry.type, {
        id: "type",
        header: "Change",
        minSize: 240,
        enableSorting: false,
        enableGlobalFilter: false,
        filterFn: "equals",
        cell: ({ row }) => <ChangeCell entry={row.original.entry} />,
    }),
    columnHelper.accessor((row) => row.entry.people.join(", "), {
        id: "people",
        header: "By",
        size: 200,
        enableGlobalFilter: false,
        filterFn: (row, _columnId, person: string) => row.original.entry.people.includes(person),
        cell: ({ row }) => <PersonCell entry={row.original.entry} />,
    }),
    columnHelper.accessor((row) => row.entry.at, {
        id: "at",
        header: "When",
        size: 130,
        sortDescFirst: true,
        enableGlobalFilter: false,
        filterFn: (row, _columnId, days: string) => getDaysAgo(row.original.entry.at) <= Number(days),
        cell: ({ getValue }) => (
            <time dateTime={getValue()} className={styles.itemCell}>
                <span>{formatDay(getValue())}</span>
                <span className={styles.secondLine}>{formatTime(getValue())}</span>
            </time>
        ),
    }),
    columnHelper.accessor((row) => row.item.type, { id: "itemType", header: "Type", enableGlobalFilter: false, filterFn: "equals" }),
    columnHelper.accessor((row) => row.entry.channel, { id: "channel", header: "Via", enableGlobalFilter: false, filterFn: "equals" }),
]);

function asText(value: unknown) {
    return typeof value === "string" ? value : undefined;
}

/** What changed in all items, newest first. A row opens the history of its item at this change. */
export function HistoryOverview() {
    const { entries, items, overview } = useHistory();
    const { globalFilter, setGlobalFilter, columnFilters, setColumnFilters, sorting, setSorting, pagination, setPagination } = overview;
    const scenario = useScenario();
    const rows = useMemo(() => {
        const allRows = entries.flatMap((entry) => {
            const item = items.find((candidate) => candidate.id === entry.itemId);
            return item != null ? [createRow(entry, item)] : [];
        });
        return applyScenario(allRows, scenario, {
            copy: (row, round) => ({ ...row, entry: { ...row.entry, id: getCopyId(row.entry.id, round) } }),
            stretch: (row) => ({ ...row, name: lengthen(row.name) }),
        });
    }, [entries, items, scenario]);
    const people = useMemo(() => [...new Set(entries.flatMap((entry) => entry.people))].sort(), [entries]);

    const table = useTable({
        columns,
        data: rows,
        getRowId: ({ entry }) => entry.id,
        initialState: { columnVisibility: { itemType: false, channel: false } },
        state: { globalFilter, columnFilters, sorting, pagination },
        onGlobalFilterChange: setGlobalFilter,
        onColumnFiltersChange: setColumnFilters,
        onSortingChange: setSorting,
        onPaginationChange: setPagination,
    });
    const typeColumn = table.getColumn("type");
    const itemTypeColumn = table.getColumn("itemType");
    const peopleColumn = table.getColumn("people");
    const atColumn = table.getColumn("at");
    const channelColumn = table.getColumn("channel");
    const onlyAssistant = channelColumn?.getFilterValue() === "assistant";

    function resetFilters() {
        table.setGlobalFilter("");
        table.resetColumnFilters(true);
    }

    return (
        <PageTypeShell currentId="history">
            <ListLayout
                header={<PageHeader eyebrow="Catalog" title="History" subtitle="Who changed what in the products and manufacturers" />}
                toolbar={
                    <FilterBar
                        searchValue={globalFilter}
                        onSearchChange={(value) => table.setGlobalFilter(value)}
                        labels={{ search: "Search by name", searchPlaceholder: "Search by name" }}
                        resultCount={table.getRowCount()}
                    >
                        {typeFilters.map((filter) => (
                            <FilterChip
                                key={filter.label}
                                selected={typeColumn?.getFilterValue() === filter.value}
                                onClick={() => typeColumn?.setFilterValue(filter.value)}
                                count={
                                    filter.value == null
                                        ? typeColumn?.getFacetedRowModel().rows.length
                                        : (typeColumn?.getFacetedUniqueValues().get(filter.value) ?? 0)
                                }
                                startAdornment={filter.icon != null ? <Icon name={filter.icon} size="small" /> : undefined}
                            >
                                {filter.label}
                            </FilterChip>
                        ))}
                        <FilterMenuChip
                            label="Type"
                            allLabel="All types"
                            options={Object.entries(itemTypeLabels).map(([value, label]) => ({ value, label }))}
                            value={asText(itemTypeColumn?.getFilterValue())}
                            onChange={(value) => itemTypeColumn?.setFilterValue(value)}
                        />
                        <FilterMenuChip
                            label="Person"
                            allLabel="All people"
                            options={people.map((name) => ({ value: name, label: name }))}
                            value={asText(peopleColumn?.getFilterValue())}
                            onChange={(value) => peopleColumn?.setFilterValue(value)}
                        />
                        <FilterMenuChip
                            label="Period"
                            allLabel="Any time"
                            options={periods}
                            value={asText(atColumn?.getFilterValue())}
                            onChange={(value) => atColumn?.setFilterValue(value)}
                        />
                        <FilterChip
                            selected={onlyAssistant}
                            onClick={() => channelColumn?.setFilterValue(onlyAssistant ? undefined : "assistant")}
                            startAdornment={<Icon name="spark" size="small" />}
                        >
                            Via assistant
                        </FilterChip>
                    </FilterBar>
                }
            >
                {scenario === "error" ? (
                    <ScenarioContent scenario={scenario} />
                ) : (
                    <Panel>
                        <Table
                            aria-label="History"
                            table={table}
                            loading={scenario === "loading"}
                            emptyState={
                                rows.length === 0 ? (
                                    <NoChanges />
                                ) : (
                                    <EmptyState
                                        icon={<Icon name="search" />}
                                        title="No matching changes"
                                        description="Check the spelling or reset the filters."
                                        actions={
                                            <Button variant="outlined" color="secondary" size="small" onClick={resetFilters}>
                                                Reset filters
                                            </Button>
                                        }
                                    />
                                )
                            }
                        />
                    </Panel>
                )}
            </ListLayout>
        </PageTypeShell>
    );
}
