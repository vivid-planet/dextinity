import { useState } from "react";

import { Icon } from "../../../../components/icon/Icon";
import { Menu } from "../../../../components/menu/Menu";
import { MenuGroup } from "../../../../components/menu/MenuGroup";
import { MenuRadioGroup } from "../../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { defaultSort, findColumn, type NewsColumnId, newsColumns, type Sort, type SortDirection } from "./newsColumns";
import styles from "./SortMenu.module.scss";

export interface SortMenuProps {
    sort: Sort | null;
    onSortChange: (sort: Sort) => void;
}

/** The sorting of the news at the end of the omnibar: the column and the direction in one menu. */
export function SortMenu({ sort: givenSort, onSortChange }: SortMenuProps) {
    const [open, setOpen] = useState(false);
    const sort = givenSort ?? defaultSort;
    const columnLabel = findColumn(sort.columnId).label;
    const ascending = sort.direction === "ascending";
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            placement="bottom-end"
            trigger={
                <button type="button" className={styles.trigger} aria-label={`Sort by ${columnLabel}, ${sort.direction}`}>
                    <Icon name={ascending ? "arrow-up" : "arrow-down"} className={styles.directionIcon} />
                    <span className={styles.label}>{columnLabel}</span>
                    <Icon name="chevron-down" className={styles.chevron} />
                </button>
            }
        >
            <MenuGroup label="Sort by">
                <MenuRadioGroup value={sort.columnId} onChange={(columnId) => onSortChange({ ...sort, columnId: columnId as NewsColumnId })}>
                    {newsColumns.map((column) => (
                        <MenuRadioItem key={column.id} value={column.id} label={column.label} />
                    ))}
                </MenuRadioGroup>
            </MenuGroup>
            <MenuSeparator />
            <MenuRadioGroup value={sort.direction} onChange={(direction) => onSortChange({ ...sort, direction: direction as SortDirection })}>
                <MenuRadioItem value="ascending" label="Ascending" icon={<Icon name="arrow-up" />} />
                <MenuRadioItem value="descending" label="Descending" icon={<Icon name="arrow-down" />} />
            </MenuRadioGroup>
        </Menu>
    );
}
