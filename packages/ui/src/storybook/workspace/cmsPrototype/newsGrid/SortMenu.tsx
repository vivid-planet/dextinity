import { useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Icon } from "../../../../components/icon/Icon";
import { IconButton } from "../../../../components/iconButton/IconButton";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { Popover } from "../../../../components/popover/Popover";
import { SegmentedControl } from "../../../../components/segmentedControl/SegmentedControl";
import { Select } from "../../../../components/select/Select";
import { defaultSort, directionLabels, findColumn, type NewsColumnId, newsColumns, type Sort, type SortDirection } from "./newsColumns";
import styles from "./SortMenu.module.scss";
import { useSortable } from "./useSortable";

export interface SortMenuProps {
    /** The columns to sort by, in their order; the first one decides, the others break ties. */
    sorts: Sort[];
    onSortsChange: (sorts: Sort[]) => void;
}

/** Reads a sort as it's shown, e.g. "Title A → Z". */
function describeSort({ columnId, direction }: Sort) {
    return `${findColumn(columnId).label} ${directionLabels(columnId)[direction]}`;
}

function describeSorts(sorts: Sort[]) {
    return sorts.map((sort, index) => `${index === 0 ? "Sort by" : "then by"} ${describeSort(sort)}`).join(", ");
}

/**
 * The sorting of the news at the end of the omnibar. The button names the first column and how many follow; the popover lists all
 * of them as levels to change, reorder, add, and remove.
 */
export function SortMenu({ sorts, onSortsChange }: SortMenuProps) {
    const [open, setOpen] = useState(false);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [first, ...others] = sorts.length > 0 ? sorts : [defaultSort];
    const sortedIds = sorts.map((sort) => sort.columnId);
    const unsortedColumns = newsColumns.filter((column) => !sortedIds.includes(column.id));
    const isDefault = sorts.length === 1 && first.columnId === defaultSort.columnId && first.direction === defaultSort.direction;
    const sortable = useSortable({
        ids: sortedIds,
        onReorder: (ids) => onSortsChange(ids.map((id) => sorts.find((sort) => sort.columnId === id) ?? { columnId: id, direction: "ascending" })),
        getLabel: (id) => findColumn(id).label,
        canHide: () => false,
    });

    function changeLevel(index: number, sort: Sort) {
        onSortsChange(sorts.map((candidate, candidateIndex) => (candidateIndex === index ? sort : candidate)));
    }

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            title="Sort"
            placement="bottom-end"
            className={styles.popover}
            trigger={
                <button type="button" className={styles.trigger} aria-label={describeSorts(sorts)}>
                    <Icon name={first.direction === "ascending" ? "arrow-up" : "arrow-down"} className={styles.directionIcon} />
                    <span className={styles.label}>{findColumn(first.columnId).label}</span>
                    {others.length > 0 && (
                        <span className={styles.moreCount} aria-hidden>
                            +{others.length}
                        </span>
                    )}
                    <Icon name="chevron-down" className={styles.chevron} />
                </button>
            }
        >
            <div className={styles.body}>
                <ol className={styles.levels}>
                    {sorts.map((sort, index) => {
                        const column = findColumn(sort.columnId);
                        const labels = directionLabels(sort.columnId);
                        return (
                            <li key={sort.columnId} className={styles.level} {...(sorts.length > 1 ? sortable.getItemProps(sort.columnId) : {})}>
                                {sorts.length > 1 ? (
                                    <button type="button" className={styles.handle} {...sortable.getHandleProps(sort.columnId)}>
                                        <Icon name="drag-indicator" />
                                    </button>
                                ) : (
                                    <span className={styles.handle} aria-hidden />
                                )}
                                <span className={styles.levelLabel}>{index === 0 ? "Sort by" : "then by"}</span>
                                <Select
                                    name={`sort-${index + 1}`}
                                    aria-label={index === 0 ? "Sort by" : `Then by, level ${index + 1}`}
                                    className={styles.columnSelect}
                                    value={sort.columnId}
                                    options={newsColumns
                                        .filter((candidate) => candidate.id === sort.columnId || !sortedIds.includes(candidate.id))
                                        .map((candidate) => ({ value: candidate.id, label: candidate.label }))}
                                    onChange={(columnId) => columnId != null && changeLevel(index, { ...sort, columnId: columnId as NewsColumnId })}
                                />
                                <SegmentedControl
                                    size="small"
                                    aria-label={`Order of ${column.label}`}
                                    className={styles.direction}
                                    options={[
                                        { value: "ascending", label: labels.ascending },
                                        { value: "descending", label: labels.descending },
                                    ]}
                                    value={sort.direction}
                                    onChange={(direction: SortDirection) => changeLevel(index, { ...sort, direction })}
                                />
                                <IconButton
                                    size="small"
                                    variant="text"
                                    color="secondary"
                                    aria-label={`Remove ${column.label} from the sorting`}
                                    className={styles.remove}
                                    disabled={sorts.length === 1}
                                    onClick={() => onSortsChange(sorts.filter((_, candidateIndex) => candidateIndex !== index))}
                                >
                                    <Icon name="close" />
                                </IconButton>
                            </li>
                        );
                    })}
                </ol>
                <span className={styles.visuallyHidden} aria-live="polite">
                    {sortable.announcement}
                </span>
                <div className={styles.footer}>
                    <Menu
                        open={addMenuOpen}
                        onOpenChange={setAddMenuOpen}
                        placement="bottom-start"
                        trigger={
                            <Button variant="text" size="small" startIcon={<Icon name="plus" />} disabled={unsortedColumns.length === 0}>
                                Then by …
                            </Button>
                        }
                    >
                        {unsortedColumns.map((column) => (
                            <MenuItem
                                key={column.id}
                                label={column.label}
                                onClick={() => onSortsChange([...sorts, { columnId: column.id, direction: "ascending" }])}
                            />
                        ))}
                    </Menu>
                    <Button
                        variant="text"
                        color="secondary"
                        size="small"
                        startIcon={<Icon name="reset" />}
                        disabled={isDefault}
                        onClick={() => onSortsChange([defaultSort])}
                    >
                        Reset to newest first
                    </Button>
                </div>
            </div>
        </Popover>
    );
}
