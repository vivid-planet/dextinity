import { useState } from "react";

import { Avatar } from "../../../components/avatar/Avatar";
import { Button } from "../../../components/button/Button";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { FilterBar } from "../../../components/filterBar/FilterBar";
import { Icon } from "../../../components/icon/Icon";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { ListLayout } from "../../../components/listLayout/ListLayout";
import { PageHeader } from "../../../components/pageHeader/PageHeader";
import { Panel } from "../../../components/panel/Panel";
import { Split } from "../../../components/split/Split";
import { PageTypeShell } from "../../pageTypes/PageTypeShell";
import { ScenarioContent, useScenario } from "../../scenario";
import { formatDay, formatTime, type HistoryEntry } from "./changeHistory";
import { ChangeTimeline, ChangeTypeChip, NoChanges, useItemEntries } from "./ChangeTimeline";
import { FilterMenuChip } from "./FilterMenuChip";
import { useHistory } from "./HistoryContext";
import { type HistoryItem, itemTypeLabels } from "./historyData";
import styles from "./historyPrototype.module.scss";

// With the values in between that a group of saves doesn't show in its result
function getAllFields(entry: HistoryEntry) {
    return [...entry.fields, ...entry.saves.flatMap((save) => save.fields)];
}

function matchesSearch(entry: HistoryEntry, search: string) {
    const query = search.trim().toLowerCase();
    const texts = [entry.variant, ...entry.people, ...getAllFields(entry).flatMap(({ field, before, after }) => [field, before, after])];
    return texts.some((text) => text?.toLowerCase().includes(query));
}

function filterEntries(entries: readonly HistoryEntry[], { search, field, person }: { search: string; field?: string; person?: string }) {
    return entries.flatMap((entry) => {
        if ((search.trim() !== "" && !matchesSearch(entry, search)) || (person != null && !entry.people.includes(person))) {
            return [];
        }
        if (field == null) {
            return [entry];
        }
        // Shows how this one field developed, without the other fields that changed with it
        const fields = entry.fields.filter((change) => change.field === field);
        const saves = entry.saves
            .map((save) => ({ ...save, fields: save.fields.filter((change) => change.field === field) }))
            .filter((save) => save.fields.length > 0);
        return saves.length > 0 ? [{ ...entry, fields, saves }] : [];
    });
}

function PersonAndTime({ entry }: { entry: HistoryEntry }) {
    return (
        <span className={styles.itemCell}>
            <span>
                {formatDay(entry.at)}, {formatTime(entry.at)}
            </span>
            <span className={styles.secondLine}>{entry.people.join(", ")}</span>
        </span>
    );
}

/** Everything that happened to one item, e.g. a product with its variants. */
export function ItemHistory({ item }: { item: HistoryItem }) {
    const { entries: allEntries, markedEntryId, setMarkedEntryId } = useHistory();
    const [search, setSearch] = useState("");
    const [field, setField] = useState<string>();
    const [person, setPerson] = useState<string>();
    const scenario = useScenario();
    const itemEntries = useItemEntries(allEntries, item.id);
    const entries = filterEntries(itemEntries, { search, field, person });
    const people = [...new Set(itemEntries.flatMap((entry) => entry.people))].sort();
    const fields = [...new Set(itemEntries.flatMap((entry) => getAllFields(entry).map((change) => change.field)))];
    const creation = itemEntries.find((entry) => entry.type === "created" && entry.variant == null);
    const typeLabel = itemTypeLabels[item.type];

    function resetFilters() {
        setSearch("");
        setField(undefined);
        setPerson(undefined);
    }

    // The mark leads to the change the user opened in the overview; once they look for something else, it only distracts
    function changeFilter<Value>(setValue: (value: Value) => void) {
        return (value: Value) => {
            setValue(value);
            setMarkedEntryId(null);
        };
    }

    return (
        <PageTypeShell currentId="history">
            <ListLayout
                header={
                    <PageHeader
                        variant="compact"
                        back={{ label: "Back to the history", href: "#history" }}
                        eyebrow={`History · ${typeLabel}`}
                        title={item.name}
                        status={item.deleted ? <ChangeTypeChip type="deleted" /> : undefined}
                        secondaryActions={
                            item.type === "product" && !item.deleted
                                ? [{ label: "Open product", icon: <Icon name="package" />, href: `#products/${item.id}` }]
                                : undefined
                        }
                    />
                }
                toolbar={
                    <FilterBar
                        searchValue={search}
                        onSearchChange={changeFilter(setSearch)}
                        labels={{
                            search: "Search in the changes",
                            searchPlaceholder: "Search in the changes",
                            resultCount: (count) => (count === 1 ? "1 change" : `${count} changes`),
                        }}
                        resultCount={entries.length}
                    >
                        <FilterMenuChip
                            label="Field"
                            allLabel="All fields"
                            options={fields.map((name) => ({ value: name, label: name }))}
                            value={field}
                            onChange={changeFilter(setField)}
                        />
                        <FilterMenuChip
                            label="Person"
                            allLabel="All people"
                            options={people.map((name) => ({ value: name, label: name }))}
                            value={person}
                            onChange={changeFilter(setPerson)}
                        />
                    </FilterBar>
                }
            >
                <Split
                    asideWidth="small"
                    aside={
                        <Panel title="At a glance">
                            <KeyValueList
                                layout="stacked"
                                items={[
                                    ...(itemEntries.length > 0 ? [{ key: "Last change", value: <PersonAndTime entry={itemEntries[0]} /> }] : []),
                                    ...(creation != null ? [{ key: "Created", value: <PersonAndTime entry={creation} /> }] : []),
                                    {
                                        key: "People",
                                        value: (
                                            <span className={styles.people}>
                                                {people.map((name) => (
                                                    <span key={name} className={styles.personCell}>
                                                        <Avatar name={name} size="small" tooltip={false} aria-hidden />
                                                        {name}
                                                    </span>
                                                ))}
                                            </span>
                                        ),
                                    },
                                ]}
                            />
                        </Panel>
                    }
                >
                    <Panel>
                        {scenario === "error" || scenario === "loading" ? (
                            <ScenarioContent scenario={scenario} />
                        ) : itemEntries.length === 0 ? (
                            <NoChanges />
                        ) : entries.length > 0 ? (
                            <ChangeTimeline entries={entries} itemType={typeLabel} markedEntryId={markedEntryId} headingLevel="h2" />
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
                        )}
                    </Panel>
                </Split>
            </ListLayout>
        </PageTypeShell>
    );
}
