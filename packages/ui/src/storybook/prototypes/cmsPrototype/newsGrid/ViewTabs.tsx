import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { Button } from "../../../../components/button/Button";
import { Icon } from "../../../../components/icon/Icon";
import { Menu } from "../../../../components/menu/Menu";
import { MenuItem } from "../../../../components/menu/MenuItem";
import { MenuRadioGroup } from "../../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../../components/menu/MenuSeparator";
import { Tabs } from "../../../../components/tabs/Tabs";
import styles from "./newsGrid.module.scss";
import type { NewsView } from "./newsViews";

const moreButtonWidth = 112;
// On a narrow screen, or with room for less than two tabs, a picker of the views is easier to use than tabs next to a "More" menu
const minTabsWidth = 520;
const minVisibleTabs = 2;

function countStyle(count: number) {
    return { "--count": `"${count}"` } as CSSProperties;
}

export interface ViewTabsProps {
    views: NewsView[];
    activeViewId: string;
    onSelect: (viewId: string) => void;
    countFor: (view: NewsView) => number;
    /** Marks the active view as changed. */
    changed: boolean;
    onShowAllViews: () => void;
}

/**
 * The views as tabs. The tabs that don't fit go into a "More" menu, keeping the active one in view; with room for less than two tabs,
 * a menu button picks the view instead.
 */
export function ViewTabs({ views, activeViewId, onSelect, countFor, changed, onShowAllViews }: ViewTabsProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const measureRef = useRef<HTMLDivElement>(null);
    const [visibleCount, setVisibleCount] = useState(views.length);
    const [moreOpen, setMoreOpen] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);

    useLayoutEffect(() => {
        const root = rootRef.current;
        const measure = measureRef.current;
        if (root == null || measure == null) {
            return;
        }
        function update() {
            if (root == null || measure == null) {
                return;
            }
            const available = root.clientWidth;
            if (available < minTabsWidth) {
                setVisibleCount(0);
                return;
            }
            const tabEnds = [...measure.querySelectorAll<HTMLElement>('[role="tab"]')].map((tab) => tab.offsetLeft + tab.offsetWidth);
            if (tabEnds.length === 0 || tabEnds[tabEnds.length - 1] <= available) {
                setVisibleCount(tabEnds.length);
                return;
            }
            const count = tabEnds.filter((end) => end + moreButtonWidth <= available).length;
            setVisibleCount(count);
        }
        update();
        const observer = new ResizeObserver(update);
        observer.observe(root);
        return () => observer.disconnect();
    }, [views, changed]);

    const renderLabel = (view: NewsView): ReactNode => (
        <span className={styles.tabLabel}>
            {view.name}
            {view.id === activeViewId && changed && <span className={styles.changedDot} role="img" aria-label="changed" />}
        </span>
    );
    const toItem = (view: NewsView) => ({ value: view.id, count: countFor(view), label: renderLabel(view) });

    const activeIndex = views.findIndex((view) => view.id === activeViewId);
    const visible = views.slice(0, visibleCount);
    if (activeIndex >= visibleCount && visibleCount > 0) {
        visible[visibleCount - 1] = views[activeIndex];
    }
    const overflow = views.filter((view) => !visible.includes(view));
    const activeView = views[activeIndex];

    return (
        <div ref={rootRef} className={styles.viewTabs}>
            <div ref={measureRef} className={styles.tabsMeasure} aria-hidden inert>
                <Tabs aria-label="Views" value={activeViewId} onChange={() => {}} items={views.map(toItem)} />
            </div>
            {visibleCount < minVisibleTabs ? (
                <div className={styles.viewPicker}>
                    <Menu
                        open={pickerOpen}
                        onOpenChange={setPickerOpen}
                        placement="bottom-start"
                        trigger={
                            <Button
                                variant="outlined"
                                color="secondary"
                                endIcon={<Icon name="chevron-down" />}
                                aria-label={`View: ${activeView.name}`}
                            >
                                <span className={styles.tabLabel}>
                                    {renderLabel(activeView)}
                                    <span className={styles.pickerCount}>{countFor(activeView)}</span>
                                </span>
                            </Button>
                        }
                    >
                        <MenuRadioGroup value={activeViewId} onChange={onSelect}>
                            {views.map((view) => (
                                <MenuRadioItem
                                    key={view.id}
                                    value={view.id}
                                    label={view.name}
                                    slotProps={{ label: { className: styles.menuCountLabel, style: countStyle(countFor(view)) } }}
                                />
                            ))}
                        </MenuRadioGroup>
                        <MenuSeparator />
                        <MenuItem label="Edit views…" icon={<Icon name="layers" />} onClick={onShowAllViews} />
                    </Menu>
                </div>
            ) : (
                <div className={styles.tabsRow}>
                    <Tabs aria-label="Views" className={styles.tabs} value={activeViewId} onChange={onSelect} items={visible.map(toItem)} />
                    {overflow.length > 0 && (
                        <Menu
                            open={moreOpen}
                            onOpenChange={setMoreOpen}
                            placement="bottom-end"
                            trigger={
                                <Button variant="text" color="secondary" size="small" endIcon={<Icon name="chevron-down" />}>
                                    {`More (${overflow.length})`}
                                </Button>
                            }
                        >
                            {overflow.map((view) => (
                                <MenuItem
                                    key={view.id}
                                    label={view.name}
                                    onClick={() => onSelect(view.id)}
                                    slotProps={{ label: { className: styles.menuCountLabel, style: countStyle(countFor(view)) } }}
                                />
                            ))}
                        </Menu>
                    )}
                </div>
            )}
        </div>
    );
}
