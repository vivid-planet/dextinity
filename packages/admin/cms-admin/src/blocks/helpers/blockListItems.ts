interface BlockListItemState {
    key: string;
    visible: boolean;
}

interface VisibilityLimits {
    minVisibleBlocks?: number;
    maxVisibleBlocks?: number;
}

function findItemIndex(items: readonly BlockListItemState[], key: string): number {
    const index = items.findIndex((item) => item.key === key);
    if (index === -1) {
        throw new Error(`No item with the key "${key}"`);
    }
    return index;
}

function clampIndex(index: number, max: number): number {
    if (!Number.isFinite(index)) {
        throw new Error(`The index must be a number, but was ${index}`);
    }
    return Math.min(Math.max(Math.trunc(index), 0), Math.max(max, 0));
}

const countVisibleItems = (items: readonly BlockListItemState[]) => items.filter((item) => item.visible).length;

export function canShowAnotherBlockListItem(items: readonly BlockListItemState[], { maxVisibleBlocks }: VisibilityLimits): boolean {
    return !maxVisibleBlocks || countVisibleItems(items) < maxVisibleBlocks;
}

function checkCanHide(items: readonly BlockListItemState[], key: string, { minVisibleBlocks }: VisibilityLimits) {
    if (minVisibleBlocks && countVisibleItems(items) <= minVisibleBlocks) {
        throw new Error(`Can't hide or remove the item "${key}", because the list must show at least ${minVisibleBlocks} items`);
    }
}

export function insertBlockListItem<Item extends BlockListItemState>(items: readonly Item[], item: Item, index?: number): Item[] {
    const position = index === undefined ? items.length : clampIndex(index, items.length);
    return [...items.slice(0, position), item, ...items.slice(position)];
}

export function removeBlockListItem<Item extends BlockListItemState>(items: readonly Item[], key: string, limits: VisibilityLimits): Item[] {
    const index = findItemIndex(items, key);
    if (items[index].visible) {
        checkCanHide(items, key, limits);
    }
    return [...items.slice(0, index), ...items.slice(index + 1)];
}

export function moveBlockListItem<Item extends BlockListItemState>(items: readonly Item[], key: string, index: number): Item[] {
    const from = findItemIndex(items, key);
    const to = clampIndex(index, items.length - 1);
    const remaining = [...items.slice(0, from), ...items.slice(from + 1)];
    return [...remaining.slice(0, to), items[from], ...remaining.slice(to)];
}

export function setBlockListItemVisibility<Item extends BlockListItemState>(
    items: readonly Item[],
    key: string,
    visible: boolean,
    limits: VisibilityLimits,
): Item[] {
    const index = findItemIndex(items, key);
    if (visible && !items[index].visible && !canShowAnotherBlockListItem(items, limits)) {
        throw new Error(`Can't show the item "${key}", because the list shows at most ${limits.maxVisibleBlocks} items`);
    }
    if (!visible && items[index].visible) {
        checkCanHide(items, key, limits);
    }
    return items.map((item) => (item.key === key ? { ...item, visible } : item));
}

/** Throws when no item has the key, rather than leaving the list as it is, which would look like a successful change. */
export function replaceBlockListItemProps<Item extends BlockListItemState & { props: unknown }>(
    items: readonly Item[],
    key: string,
    props: unknown,
): Item[] {
    findItemIndex(items, key);
    return items.map((item) => (item.key === key ? { ...item, props } : item));
}
