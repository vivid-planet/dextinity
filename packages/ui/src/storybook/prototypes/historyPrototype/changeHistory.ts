import { type Change, type FieldChange, now, type Product, productStatuses } from "./historyData";

/** What the history shows as one entry: a change, or several that one person published in quick succession. */
export interface HistoryEntry extends Change {
    /** The single changes, newest first; one for an entry that isn't grouped. */
    saves: Change[];
}

const maxPauseBetweenSaves = 10 * 60 * 1000;

function toTime(at: string) {
    return new Date(at).getTime();
}

function belongTogether(newer: Change, older: Change) {
    return (
        newer.type === "changed" &&
        older.type === "changed" &&
        newer.people.length === 1 &&
        older.people.length === 1 &&
        newer.people[0] === older.people[0] &&
        newer.publishedBy == null &&
        older.publishedBy == null &&
        newer.channel === older.channel &&
        toTime(newer.at) - toTime(older.at) <= maxPauseBetweenSaves
    );
}

/** The result of several changes, newest first: the first value before and the last one after. A field that is as before is left out. */
export function mergeFields(saves: readonly Change[]): FieldChange[] {
    const merged = new Map<string, FieldChange>();
    for (const save of [...saves].reverse()) {
        for (const change of save.fields) {
            const known = merged.get(change.field);
            merged.set(change.field, known == null ? change : { ...known, after: change.after });
        }
    }
    return [...merged.values()].filter(({ before, after }) => before !== after);
}

/**
 * The entries for changes, newest first. With `grouped`, changes of the same item by the same person count as one entry when no more
 * than ten minutes and no other change of the item are between them.
 */
export function createEntries(changes: readonly Change[], { grouped }: { grouped: boolean }): HistoryEntry[] {
    const groups: Change[][] = [];
    const latestGroups = new Map<string, Change[]>();
    for (const change of changes) {
        const key = `${change.itemId}/${change.variant ?? ""}`;
        const group = latestGroups.get(key);
        const newer = group?.at(-1);
        if (grouped && group != null && newer != null && belongTogether(newer, change)) {
            group.push(change);
        } else {
            const newGroup = [change];
            groups.push(newGroup);
            latestGroups.set(key, newGroup);
        }
    }
    return groups.map((saves) => ({ ...saves[0], saves, fields: saves.length === 1 ? saves[0].fields : mergeFields(saves) }));
}

export type DiffPart = { type: "same" | "removed" | "added"; text: string };

/** The words of two texts in one line: those both have, those only `before` has, and those only `after` has. */
export function diffWords(before: string, after: string): DiffPart[] {
    const old = before.split(/(?<=\s)/);
    const next = after.split(/(?<=\s)/);
    // A word at the end has no space after it, which is no difference
    const isSame = (oldIndex: number, nextIndex: number) => old[oldIndex].trim() === next[nextIndex].trim();
    const lengths = Array.from({ length: old.length + 1 }, () => new Array<number>(next.length + 1).fill(0));
    for (let i = old.length - 1; i >= 0; i--) {
        for (let j = next.length - 1; j >= 0; j--) {
            lengths[i][j] = isSame(i, j) ? lengths[i + 1][j + 1] + 1 : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
        }
    }
    const parts: DiffPart[] = [];
    const add = (type: DiffPart["type"], text: string) => {
        const last = parts.at(-1);
        if (last?.type === type) {
            last.text += text;
        } else {
            parts.push({ type, text });
        }
    };
    let i = 0;
    let j = 0;
    while (i < old.length || j < next.length) {
        if (i < old.length && j < next.length && isSame(i, j)) {
            add("same", next[j].length >= old[i].length ? next[j] : old[i]);
            i++;
            j++;
        } else if (i < old.length && (j >= next.length || lengths[i + 1][j] >= lengths[i][j + 1])) {
            add("removed", old[i]);
            i++;
        } else {
            add("added", next[j]);
            j++;
        }
    }
    return parts;
}

/** Whether two texts share enough words to show them as one text with the differences marked, instead of one after the other. */
export function isEdit(parts: readonly DiffPart[]) {
    const lengthOf = (type: DiffPart["type"]) => parts.filter((part) => part.type === type).reduce((sum, { text }) => sum + text.length, 0);
    return lengthOf("same") >= Math.max(lengthOf("removed"), lengthOf("added"));
}

export function formatPrice(price: number | null) {
    return price == null ? null : price.toLocaleString("en-IE", { style: "currency", currency: "EUR" });
}

function formatStock(stock: number | null) {
    return stock == null ? null : `${stock.toLocaleString("en-IE")} ${stock === 1 ? "unit" : "units"}`;
}

/** The values of a product by field, as the history shows them. */
export function formatFields(product: Product): Record<string, string | null> {
    return {
        Name: product.name || null,
        SKU: product.sku || null,
        Manufacturer: product.manufacturer,
        Category: product.category,
        Status: productStatuses[product.status].label,
        "Price (net)": formatPrice(product.price),
        Stock: formatStock(product.stock),
        Description: product.description || null,
    };
}

/** The fields in which two versions of a product differ. */
export function compareProducts(before: Product, after: Product): FieldChange[] {
    const oldValues = formatFields(before);
    return Object.entries(formatFields(after)).flatMap(([field, value]) =>
        value === oldValues[field] ? [] : [{ field, before: oldValues[field], after: value }],
    );
}

function startOfDay(date: Date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** How many calendar days ago the change was, `0` for today. */
export function getDaysAgo(at: string) {
    return Math.round((startOfDay(now) - startOfDay(new Date(at))) / (24 * 60 * 60 * 1000));
}

export function formatDay(at: string) {
    const daysAgo = getDaysAgo(at);
    if (daysAgo <= 0) {
        return "Today";
    }
    return daysAgo === 1 ? "Yesterday" : new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(at: string, { seconds = false } = {}) {
    return new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: seconds ? "2-digit" : undefined });
}

export function toIsoLocal(date: Date) {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
