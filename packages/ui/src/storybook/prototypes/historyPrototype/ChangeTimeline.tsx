import { Fragment, useEffect, useRef, useState } from "react";

import { Avatar } from "../../../components/avatar/Avatar";
import { Button } from "../../../components/button/Button";
import { Chip } from "../../../components/chip/Chip";
import { EmptyState } from "../../../components/emptyState/EmptyState";
import { Icon } from "../../../components/icon/Icon";
import { KeyValueList } from "../../../components/keyValueList/KeyValueList";
import { applyScenario, getCopyId, lengthen, useScenario } from "../../scenario";
import { formatDay, formatTime, type HistoryEntry } from "./changeHistory";
import type { Change, ChangeType, FieldChange } from "./historyData";
import { whenSetting } from "./historyOptions";
import styles from "./historyPrototype.module.scss";
import { ValueDiff } from "./ValueDiff";

const shownFields = 3;

/** Marks what stands out: an item that was created or deleted. The usual change stays quiet. */
export function ChangeTypeChip({ type }: { type: ChangeType }) {
    if (type === "changed") {
        return null;
    }
    return (
        <Chip size="small" variant="outlined" color={type === "created" ? "success" : "error"}>
            {type === "created" ? "Created" : "Deleted"}
        </Chip>
    );
}

export function AssistantHint() {
    return (
        <span className={styles.assistant}>
            <Icon name="spark" size="small" />
            Via assistant
        </span>
    );
}

export function formatDuration(saves: readonly Change[]) {
    const milliseconds = new Date(saves[0].at).getTime() - new Date(saves[saves.length - 1].at).getTime();
    const minutes = Math.max(1, Math.round(milliseconds / 60_000));
    return `${minutes} min`;
}

function People({ names }: { names: readonly string[] }) {
    return names.map((name, index) => (
        <Fragment key={name}>
            {index > 0 && (index === names.length - 1 ? " and " : ", ")}
            <b className={styles.person}>{name}</b>
        </Fragment>
    ));
}

function Fields({ type, fields, showPeople }: { type: ChangeType; fields: readonly FieldChange[]; showPeople: boolean }) {
    return (
        <KeyValueList
            className={styles.fields}
            items={fields.map((change) => ({
                key: change.field,
                value: (
                    <span className={styles.fieldValue}>
                        {type === "changed" ? (
                            <ValueDiff change={change} />
                        ) : (
                            (change.after ?? change.before ?? <span className={styles.empty}>Empty</span>)
                        )}
                        {showPeople && change.by != null && <span className={styles.fieldPerson}>{change.by}</span>}
                    </span>
                ),
            }))}
        />
    );
}

function Entry({ entry, itemType, marked }: { entry: HistoryEntry; itemType: string; marked: boolean }) {
    const [showsAllFields, setShowsAllFields] = useState(false);
    const [showsSaves, setShowsSaves] = useState(false);
    const hasTimeColumn = whenSetting.useValue() === "column";
    const ref = useRef<HTMLLIElement>(null);

    useEffect(() => {
        if (!marked) {
            return;
        }
        // The prototype scrolls a page that opens to its top, right after this effect
        const frame = requestAnimationFrame(() => ref.current?.scrollIntoView({ block: "center" }));
        return () => cancelAnimationFrame(frame);
    }, [marked]);

    // One field more than the limit takes no more room than the button that would show it
    const canCollapse = entry.fields.length > shownFields + 1;
    const fields = canCollapse && !showsAllFields ? entry.fields.slice(0, shownFields) : entry.fields;
    const isGrouped = entry.saves.length > 1;
    const target = entry.variant != null ? `variant “${entry.variant}”` : `the ${itemType.toLowerCase()}`;

    return (
        <li ref={ref} className={styles.entry} data-marked={marked ? "" : undefined} aria-current={marked || undefined}>
            {hasTimeColumn && (
                <time dateTime={entry.at} className={styles.entryTime}>
                    {formatTime(entry.at)}
                </time>
            )}
            <Avatar name={entry.people[0]} tooltip={false} aria-hidden className={styles.entryAvatar} />
            <div className={styles.entryBody}>
                <p className={styles.entryTitle}>
                    <People names={entry.people} />{" "}
                    <span className={styles.verb} data-type={entry.type}>
                        {entry.type}
                    </span>{" "}
                    {target}
                </p>
                {(!hasTimeColumn || entry.channel === "assistant" || entry.publishedBy != null) && (
                    <p className={styles.entryMeta}>
                        {!hasTimeColumn && (
                            <time dateTime={entry.at}>
                                {formatDay(entry.at)}, {formatTime(entry.at)}
                            </time>
                        )}
                        {entry.channel === "assistant" && <AssistantHint />}
                        {entry.publishedBy != null && <span>Published by {entry.publishedBy}</span>}
                    </p>
                )}
                {fields.length > 0 ? (
                    <Fields type={entry.type} fields={fields} showPeople={entry.people.length > 1} />
                ) : (
                    <p className={styles.entryMeta}>In the end, every field is as before.</p>
                )}
                {(canCollapse || isGrouped) && (
                    <div className={styles.entryActions}>
                        {canCollapse && (
                            <Button
                                variant="text"
                                color="secondary"
                                size="small"
                                endIcon={<Icon name={showsAllFields ? "chevron-up" : "chevron-down"} />}
                                onClick={() => setShowsAllFields(!showsAllFields)}
                            >
                                {showsAllFields ? "Show fewer fields" : `Show ${entry.fields.length - shownFields} more fields`}
                            </Button>
                        )}
                        {isGrouped && (
                            <Button
                                variant="text"
                                color="secondary"
                                size="small"
                                endIcon={<Icon name={showsSaves ? "chevron-up" : "chevron-down"} />}
                                aria-expanded={showsSaves}
                                onClick={() => setShowsSaves(!showsSaves)}
                            >
                                {`${entry.saves.length} saves in ${formatDuration(entry.saves)}`}
                            </Button>
                        )}
                    </div>
                )}
                {showsSaves && (
                    <ol className={styles.saves}>
                        {entry.saves.map((save) => (
                            <li key={save.id} className={styles.save}>
                                <time dateTime={save.at} className={styles.saveTime}>
                                    {formatTime(save.at, { seconds: true })}
                                </time>
                                <Fields type={save.type} fields={save.fields} showPeople={false} />
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </li>
    );
}

function groupByDay(entries: readonly HistoryEntry[]) {
    const days = new Map<string, HistoryEntry[]>();
    for (const entry of entries) {
        const day = entry.at.slice(0, 10);
        days.set(day, [...(days.get(day) ?? []), entry]);
    }
    return [...days.values()];
}

/** The entries of one item, as the scenario has them. */
export function useItemEntries(entries: readonly HistoryEntry[], itemId: string) {
    const scenario = useScenario();
    return applyScenario(
        entries.filter((entry) => entry.itemId === itemId),
        scenario,
        {
            copy: (entry, round) => ({ ...entry, id: getCopyId(entry.id, round) }),
            stretch: (entry) => ({
                ...entry,
                fields: entry.fields.map((change) => ({ ...change, after: change.after != null ? lengthen(change.after) : null })),
            }),
        },
    );
}

export function NoChanges() {
    return (
        <EmptyState
            icon={<Icon name="history" />}
            title="No changes yet"
            description="Changes appear here as soon as someone creates, changes, or deletes something."
        />
    );
}

/** The history of one item, newest first: who changed what, with the old and the new values right there. */
export function ChangeTimeline({
    entries,
    itemType,
    markedEntryId,
    headingLevel: Heading,
}: {
    entries: readonly HistoryEntry[];
    /** What the item is, e.g. "Product". */
    itemType: string;
    /** The entry the user came for. */
    markedEntryId?: string | null;
    headingLevel: "h2" | "h3";
}) {
    const hasTimeColumn = whenSetting.useValue() === "column";
    const renderEntries = (shownEntries: readonly HistoryEntry[]) => (
        <ol className={styles.entries}>
            {shownEntries.map((entry) => (
                <Entry key={entry.id} entry={entry} itemType={itemType} marked={entry.id === markedEntryId} />
            ))}
        </ol>
    );

    return (
        <div className={styles.timeline} data-when={hasTimeColumn ? "column" : "line"}>
            {hasTimeColumn
                ? groupByDay(entries).map((dayEntries) => (
                      <section key={dayEntries[0].at.slice(0, 10)} className={styles.day}>
                          <Heading className={styles.dayTitle}>{formatDay(dayEntries[0].at)}</Heading>
                          {renderEntries(dayEntries)}
                      </section>
                  ))
                : renderEntries(entries)}
        </div>
    );
}
