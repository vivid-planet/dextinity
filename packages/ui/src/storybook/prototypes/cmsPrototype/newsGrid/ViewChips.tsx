import { FilterChip } from "../../../../components/filterChip/FilterChip";
import styles from "./newsGrid.module.scss";
import type { ViewTabsProps } from "./ViewTabs";

/** The views as filter chips, like the quick filters of the first variant. They wrap onto more lines instead of hiding in a menu; all views
 * are in the "Edit views" panel. */
export function ViewChips({ views, activeViewId, onSelect, countFor, changed }: ViewTabsProps) {
    return (
        <div className={styles.viewChips} role="group" aria-label="Views">
            {views.map((view) => (
                <FilterChip
                    key={view.id}
                    selected={view.id === activeViewId}
                    onClick={() => onSelect(view.id)}
                    count={countFor(view)}
                    endAdornment={
                        view.id === activeViewId && changed ? <span className={styles.changedDot} role="img" aria-label="changed" /> : undefined
                    }
                >
                    {view.name}
                </FilterChip>
            ))}
        </div>
    );
}
