interface ChildBlockListItem {
    key: string;
    visible: boolean;
}

function findItemIndex(items: readonly ChildBlockListItem[], key: string): number {
    const index = items.findIndex((item) => item.key === key);
    if (index === -1) {
        throw new Error(`No item with the key "${key}"`);
    }
    return index;
}

export function insertChildBlockListItem<Item extends ChildBlockListItem>(items: readonly Item[], item: Item, index?: number): Item[] {
    const position = index === undefined ? items.length : clampIndex(index, items.length);
    return [...items.slice(0, position), item, ...items.slice(position)];
}

export function removeChildBlockListItem<Item extends ChildBlockListItem>(items: readonly Item[], key: string): Item[] {
    const index = findItemIndex(items, key);
    return [...items.slice(0, index), ...items.slice(index + 1)];
}

export function moveChildBlockListItem<Item extends ChildBlockListItem>(items: readonly Item[], key: string, index: number): Item[] {
    const from = findItemIndex(items, key);
    const to = clampIndex(index, items.length - 1);
    const remaining = [...items.slice(0, from), ...items.slice(from + 1)];
    return [...remaining.slice(0, to), items[from], ...remaining.slice(to)];
}

export function setChildBlockListItemVisibility<Item extends ChildBlockListItem>(
    items: readonly Item[],
    key: string,
    { visible, maxVisibleBlocks }: { visible: boolean; maxVisibleBlocks?: number },
): Item[] {
    const index = findItemIndex(items, key);
    if (visible && !items[index].visible && !canShowAnotherChildBlockListItem(items, maxVisibleBlocks)) {
        throw new Error(`Can't show the item "${key}", because ${maxVisibleBlocks} items are visible already, the maximum`);
    }
    return items.map((item) => (item.key === key ? { ...item, visible } : item));
}

export function updateChildBlockListItemProps<Item extends ChildBlockListItem & { props: unknown }>(
    items: readonly Item[],
    key: string,
    props: unknown,
): Item[] {
    findItemIndex(items, key);
    return items.map((item) => (item.key === key ? { ...item, props } : item));
}

export function canShowAnotherChildBlockListItem(items: readonly ChildBlockListItem[], maxVisibleBlocks?: number): boolean {
    return !maxVisibleBlocks || countVisibleItems(items) < maxVisibleBlocks;
}

function countVisibleItems(items: readonly ChildBlockListItem[]): number {
    return items.filter((item) => item.visible).length;
}

function clampIndex(index: number, max: number): number {
    if (!Number.isFinite(index)) {
        throw new Error(`The index must be a number, but was ${index}`);
    }
    return Math.min(Math.max(Math.trunc(index), 0), Math.max(max, 0));
}
