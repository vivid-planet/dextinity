import type { ReactNode } from "react";

import type { BlockPickerCategory } from "../../../components/blockPicker/BlockPicker";
import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { findImage } from "./blockAssets";
import type { Asset } from "./cmsData";
import { activeMediaType, createMediaFields, mediaSourceKeys, mediaSummary, mediaThumbnail, missingMedia, validateMedia } from "./mediaBlock";

export type PageBlockType =
    "contentGroup" | "space" | "heading" | "richText" | "columns" | "column" | "media" | "keyFacts" | "keyFact" | "callToAction" | "anchor";

/**
 * A block of the page. Its fields are plain strings, so the editor can render and validate them from the block type's definition;
 * `lists` holds the nested blocks by the list's key, e.g. the content of a content group.
 */
export interface PageBlock {
    id: string;
    type: PageBlockType;
    visible: boolean;
    fields: Record<string, string>;
    lists: Record<string, PageBlock[]>;
}

interface FieldDefinitionBase {
    key: string;
    label: string;
    description?: string;
    /** The website leaves the block out while this is empty. Nothing is required for saving. */
    isNeeded?: boolean;
    /** Shows the field only while this returns `true`, e.g. the layout of two columns. */
    isShown?: (fields: Record<string, string>) => boolean;
}

export type BlockFieldDefinition = FieldDefinitionBase &
    ({ kind: "text" | "textarea" } | { kind: "select" | "segmented"; options: { value: string; label: string; icon?: ReactNode }[] });

export interface BlockListDefinition {
    key: string;
    label: string;
    /** "item" for lists of one kind of block, e.g. key facts; "block" for lists that take several kinds. */
    itemNoun: "block" | "item";
    allowedTypes: PageBlockType[];
    /** The blocks are given by the parent, e.g. the columns of a columns block: no adding, moving, or deleting. */
    isFixed?: boolean;
    /** How many of the blocks are in use, e.g. one of two columns; the others keep their content but aren't shown. */
    shownCount?: (fields: Record<string, string>) => number;
    /** Says that the website leaves the block out while no block of the list is shown there. */
    missingMessage?: string;
}

export interface BlockTypeDefinition {
    label: string;
    description: string;
    icon: ReactNode;
    category?: string;
    keywords?: string[];
    fields: BlockFieldDefinition[];
    lists?: BlockListDefinition[];
    create: () => Pick<PageBlock, "fields" | "lists">;
    /** The details below the title in the block list, e.g. the image's file name. */
    summary: (block: PageBlock) => string | undefined;
    /** What a search finds the block by besides its title and summary, instead of all its fields. */
    searchText?: (block: PageBlock) => string;
    /** What is missing for the website, for blocks with their own fields. */
    missing?: (fields: Record<string, string>) => string | undefined;
    /** Finds wrong values, by field key. Empty fields aren't wrong. */
    validate?: (fields: Record<string, string>) => Record<string, string>;
}

export type PreviewDevice = "desktop" | "tablet" | "mobile";

export const previewDevices: { value: PreviewDevice; label: string; icon: IconName }[] = [
    { value: "mobile", label: "Mobile", icon: "device-phone" },
    { value: "tablet", label: "Tablet", icon: "device-tablet" },
    { value: "desktop", label: "Desktop", icon: "device-desktop" },
];

export type SpaceSize = "xs" | "s" | "m" | "l" | "xl";

/**
 * The spacing scale of the sample site's design system, in px per device. The website applies it through its breakpoints, the
 * editor's preview through the previewed device.
 */
export const spacingScale: { value: SpaceSize; label: string; name: string; heights: Record<PreviewDevice, number> }[] = [
    { value: "xs", label: "XS", name: "Extra small", heights: { mobile: 8, tablet: 12, desktop: 16 } },
    { value: "s", label: "S", name: "Small", heights: { mobile: 16, tablet: 24, desktop: 32 } },
    { value: "m", label: "M", name: "Medium", heights: { mobile: 24, tablet: 40, desktop: 56 } },
    { value: "l", label: "L", name: "Large", heights: { mobile: 40, tablet: 64, desktop: 96 } },
    { value: "xl", label: "XL", name: "Extra large", heights: { mobile: 64, tablet: 96, desktop: 144 } },
];

export const fixedSpaceHeight = { min: 0, sliderMax: 200, max: 400, step: 4 };

export function spaceStep(fields: Record<string, string>) {
    return spacingScale.find(({ value }) => value === fields.size) ?? spacingScale[2];
}

export function spaceHeight(fields: Record<string, string>, device: PreviewDevice) {
    return fields.mode === "fixed" ? Number(fields.height) : spaceStep(fields).heights[device];
}

/** The size of the scale whose height on the device is closest to the height, e.g. while dragging the space in the preview. */
export function nearestSpaceSize(height: number, device: PreviewDevice): SpaceSize {
    return spacingScale.reduce((nearest, step) =>
        Math.abs(step.heights[device] - height) < Math.abs(nearest.heights[device] - height) ? step : nearest,
    ).value;
}

export function snapFixedSpaceHeight(height: number) {
    const snapped = Math.round(height / fixedSpaceHeight.step) * fixedSpaceHeight.step;
    return Math.min(fixedSpaceHeight.max, Math.max(fixedSpaceHeight.min, snapped));
}

export function spaceSummary(fields: Record<string, string>) {
    if (fields.mode === "fixed") {
        return `Fixed · ${fields.height} px`;
    }
    const { label, heights } = spaceStep(fields);
    return `Dynamic · ${label} · ${heights.mobile}–${heights.desktop} px`;
}

// On the dark one, the website shows the blocks inside in their inverted variant; the blocks themselves have no setting for it
const backgrounds = [
    { value: "Background 1", label: "Background 1" },
    { value: "Background 2", label: "Background 2" },
    { value: "Background 3", label: "Background 3" },
    { value: "Background 4", label: "Background 4 · Dark" },
];
const columnLayouts = [
    { value: "weightedLeft", label: "Weighted left · 2:1" },
    { value: "weightedRight", label: "Weighted right · 1:2" },
    { value: "sameWidth", label: "Same width · 1:1" },
];
const linkPattern = /^(\/|#|https?:\/\/)\S*$/;

const contentTypes: PageBlockType[] = ["space", "heading", "richText", "columns", "media", "keyFacts", "callToAction", "anchor"];
const columnContentTypes: PageBlockType[] = ["space", "heading", "richText", "media", "callToAction", "anchor"];

function newBlock(type: PageBlockType, fields: Record<string, string> = {}, lists: Record<string, PageBlock[]> = {}): PageBlock {
    const base = blockTypes[type].create();
    return { id: crypto.randomUUID(), type, visible: true, fields: { ...base.fields, ...fields }, lists: { ...base.lists, ...lists } };
}

function firstLine(text: string | undefined) {
    return text
        ?.split("\n")
        .find((line) => line.trim() !== "")
        ?.trim();
}

const blockCategories: BlockPickerCategory[] = [
    { value: "layout", label: "Layout" },
    { value: "text", label: "Text" },
    { value: "media", label: "Media" },
    { value: "teaser", label: "Teaser" },
    { value: "structuredContent", label: "Structured content" },
    { value: "navigation", label: "Navigation" },
    { value: "forms", label: "Forms" },
];

/** The types that can be added on their own, i.e. not the parts of another block like a column. */
export const insertableTypes: PageBlockType[] = ["contentGroup", ...contentTypes];

export const blockTypes: Record<PageBlockType, BlockTypeDefinition> = {
    contentGroup: {
        label: "Content group",
        description: "A section of the page with its own background",
        icon: <Icon name="blocks" />,
        category: "layout",
        keywords: ["section"],
        fields: [
            {
                key: "background",
                label: "Background color",
                kind: "select",
                options: backgrounds,
            },
        ],
        lists: [{ key: "content", label: "Content", itemNoun: "block", allowedTypes: contentTypes }],
        create: () => ({ fields: { background: "Background 1" }, lists: { content: [] } }),
        summary: (block) => block.fields.background,
    },
    space: {
        label: "Space",
        description: "Vertical space between blocks",
        icon: <Icon name="maximize" />,
        category: "layout",
        keywords: ["spacer", "gap", "distance"],
        // The space edits its fields with its own controls, see SpaceFields
        fields: [],
        create: () => ({ fields: { mode: "dynamic", size: "m", height: "40" }, lists: {} }),
        summary: (block) => spaceSummary(block.fields),
    },
    heading: {
        label: "Heading",
        description: "A title with an optional eyebrow above it",
        icon: <Icon name="heading" />,
        category: "text",
        keywords: ["title", "headline"],
        fields: [
            { key: "eyebrow", label: "Eyebrow", kind: "text" },
            { key: "headline", label: "Headline", kind: "textarea", isNeeded: true },
        ],
        create: () => ({ fields: { eyebrow: "", headline: "" }, lists: {} }),
        summary: (block) => block.fields.eyebrow || undefined,
    },
    richText: {
        label: "Rich text",
        description: "Paragraphs, lists, and links",
        icon: <Icon name="paragraph" />,
        category: "text",
        keywords: ["text", "paragraph"],
        fields: [{ key: "text", label: "Text", kind: "textarea", isNeeded: true }],
        create: () => ({ fields: { text: "" }, lists: {} }),
        summary: () => undefined,
    },
    columns: {
        label: "Columns",
        description: "Blocks in one or two columns",
        icon: <Icon name="columns-3" />,
        category: "layout",
        keywords: ["grid", "layout"],
        fields: [
            {
                key: "count",
                label: "Columns",
                kind: "segmented",
                options: [
                    { value: "1", label: "One" },
                    { value: "2", label: "Two" },
                ],
            },
            { key: "layout", label: "Layout", kind: "select", options: columnLayouts, isShown: (fields) => fields.count === "2" },
        ],
        lists: [
            {
                key: "columns",
                label: "Columns",
                itemNoun: "item",
                allowedTypes: ["column"],
                isFixed: true,
                shownCount: (fields) => Number(fields.count),
            },
        ],
        create: () => ({
            fields: { count: "2", layout: "weightedLeft" },
            lists: { columns: [newBlock("column", { name: "Column 1" }), newBlock("column", { name: "Column 2" })] },
        }),
        summary: (block) =>
            block.fields.count === "1" ? "One column" : (columnLayouts.find(({ value }) => value === block.fields.layout)?.label ?? "Two columns"),
    },
    column: {
        label: "Column",
        description: "The blocks of a column",
        icon: <Icon name="columns-3" />,
        fields: [],
        lists: [{ key: "content", label: "Content", itemNoun: "block", allowedTypes: columnContentTypes }],
        create: () => ({ fields: { name: "Column" }, lists: { content: [] } }),
        summary: (block) => {
            const count = block.lists.content.length;
            return count === 1 ? "1 block" : `${count} blocks`;
        },
    },
    media: {
        label: "Media",
        description: "An image or a video, also from YouTube or Vimeo",
        icon: <Icon name="image" />,
        category: "media",
        keywords: ["picture", "photo", "film", "movie"],
        // The type decides about the other fields, see MediaBlockFields
        fields: [],
        create: () => ({ fields: createMediaFields(), lists: {} }),
        summary: (block) => mediaSummary(block.fields),
        missing: missingMedia,
        validate: validateMedia,
        // The fields also keep what the types not shown had
        searchText: (block) => mediaSummary(block.fields),
    },
    keyFacts: {
        label: "Key facts",
        description: "Short facts side by side, each with an icon",
        icon: <Icon name="grid" />,
        category: "text",
        keywords: ["facts", "numbers", "features"],
        fields: [],
        lists: [{ key: "facts", label: "Facts", itemNoun: "item", allowedTypes: ["keyFact"], missingMessage: "No finished fact" }],
        create: () => ({ fields: {}, lists: { facts: [newBlock("keyFact")] } }),
        summary: (block) => {
            const count = block.lists.facts.length;
            return count === 1 ? "1 fact" : `${count} facts`;
        },
    },
    keyFact: {
        label: "Key fact",
        description: "A fact with an icon and a description",
        icon: <Icon name="badge" />,
        fields: [
            { key: "label", label: "Label", kind: "text", isNeeded: true },
            { key: "description", label: "Description", kind: "textarea" },
        ],
        create: () => ({ fields: { label: "", description: "" }, lists: {} }),
        summary: (block) => firstLine(block.fields.description),
    },
    callToAction: {
        label: "Call to action",
        description: "A button that leads to the next step",
        icon: <Icon name="arrow-right" />,
        category: "navigation",
        keywords: ["button", "link", "cta"],
        fields: [
            { key: "label", label: "Button label", kind: "text", isNeeded: true },
            { key: "link", label: "Link", kind: "text", isNeeded: true, description: "A path on this site, an anchor, or a URL" },
        ],
        create: () => ({ fields: { label: "", link: "" }, lists: {} }),
        summary: (block) => block.fields.link || undefined,
        validate: (fields): Record<string, string> =>
            fields.link.trim() !== "" && !linkPattern.test(fields.link.trim())
                ? { link: "Enter a path like /contact, an anchor like #facts, or a URL starting with https://" }
                : {},
    },
    anchor: {
        label: "Anchor",
        description: "A jump mark that links can point to",
        icon: <Icon name="link" />,
        category: "navigation",
        keywords: ["jump", "hash"],
        fields: [{ key: "name", label: "Name", kind: "text", isNeeded: true, description: "Links point to it as #name" }],
        create: () => ({ fields: { name: "" }, lists: {} }),
        summary: (block) => (block.fields.name ? `#${block.fields.name}` : undefined),
        validate: (fields): Record<string, string> => (/\s/.test(fields.name.trim()) ? { name: "Use no spaces, e.g. open-source" } : {}),
    },
};

export function createBlock(type: PageBlockType): PageBlock {
    return newBlock(type);
}

export function duplicateBlock(block: PageBlock): PageBlock {
    return {
        ...block,
        id: crypto.randomUUID(),
        lists: Object.fromEntries(Object.entries(block.lists).map(([key, blocks]) => [key, blocks.map(duplicateBlock)])),
    };
}

export function wrapInContentGroup(block: PageBlock) {
    return newBlock("contentGroup", {}, { content: [block] });
}

/** Copies of the blocks with new IDs, for pasting them. */
export function copyBlocks(blocks: PageBlock[]) {
    return blocks.map(duplicateBlock);
}

/** The blocks and all blocks inside them, depth first. */
export function flattenBlocks(blocks: PageBlock[]): PageBlock[] {
    return blocks.flatMap((block) => [block, ...flattenBlocks(Object.values(block.lists).flat())]);
}

export function countHidden(blocks: PageBlock[]) {
    return flattenBlocks(blocks).filter((block) => !block.visible).length;
}

export function blockLabel(block: PageBlock) {
    return block.type === "column" ? block.fields.name : blockTypes[block.type].label;
}

/** The title in the block list: the block's own text, or the first heading inside it, else its type. */
export function blockTitle(block: PageBlock): string {
    const ownTitle = firstLine(block.fields.headline) ?? firstLine(block.fields.label) ?? firstLine(block.fields.text);
    if (ownTitle != null) {
        return ownTitle;
    }
    for (const child of Object.values(block.lists).flat()) {
        if (child.type === "heading" || child.type === "columns" || child.type === "column") {
            const childTitle = blockTitle(child);
            if (childTitle !== blockLabel(child)) {
                return childTitle;
            }
        }
    }
    return blockLabel(block);
}

export function blockSummary(block: PageBlock) {
    const label = blockLabel(block);
    const details = blockTypes[block.type].summary(block);
    const title = blockTitle(block);
    return [title === label ? undefined : label, details].filter((part) => part != null && part !== "").join(" · ") || undefined;
}

/** The image or video the block shows, for its thumbnail in the block list. */
export function blockThumbnail(block: PageBlock): string | undefined {
    if (block.type === "media") {
        return mediaThumbnail(block.fields);
    }
    for (const child of Object.values(block.lists).flat()) {
        if (child.visible) {
            const thumbnail = blockThumbnail(child);
            if (thumbnail != null) {
                return thumbnail;
            }
        }
    }
    return undefined;
}

/** The first image the website shows on the page, which shared links use unless the page sets another one. */
export function firstImage(blocks: PageBlock[]): Asset | null {
    for (const block of blocks) {
        if (isOnWebsite(block)) {
            const lists = blockTypes[block.type].lists ?? [];
            const image =
                block.type === "media" && activeMediaType(block.fields) === "image"
                    ? findImage(block.fields[mediaSourceKeys.image])
                    : firstImage(lists.flatMap((list) => shownBlocks(block, list)));
            if (image != null) {
                return image;
            }
        }
    }
    return null;
}

export function shownBlocks(block: PageBlock, list: BlockListDefinition) {
    const blocks = block.lists[list.key] ?? [];
    return list.shownCount ? blocks.slice(0, list.shownCount(block.fields)) : blocks;
}

/** Where a list of blocks is: the list `listKey` of the block `parentId`, or the page's blocks for `null`. */
export interface ListAddress {
    parentId: string | null;
    listKey: string;
}

export const pageListAddress: ListAddress = { parentId: null, listKey: "blocks" };

export const pageListDefinition: BlockListDefinition = {
    key: "blocks",
    label: "Blocks",
    itemNoun: "block",
    allowedTypes: ["contentGroup", "space", "anchor"],
};

/** A place for a new block. */
export interface InsertTarget {
    address: ListAddress;
    index: number;
    list: BlockListDefinition;
}

/** Whether a new block at the page's level gets a content group around it, because the page doesn't take its type directly. */
export function needsContentGroup({ parentId }: ListAddress, type: PageBlockType) {
    return parentId == null && !pageListDefinition.allowedTypes.includes(type);
}

/**
 * Whether the list takes a new block of the type. A page without a content group takes every type, so a page can start with any block.
 */
export function takesNewBlock(address: ListAddress, list: BlockListDefinition, blocks: PageBlock[], type: PageBlockType) {
    const startsPage = address.parentId == null && insertableTypes.includes(type) && !blocks.some((block) => block.type === "contentGroup");
    return list.allowedTypes.includes(type) || startsPage;
}

/**
 * Where a block of the type goes when the user picks no place: into the open block, else after it or after the closest block around it.
 * With no open block, it goes to the end of the page. A type the page doesn't take goes into the content group closest above.
 */
export function defaultInsertTarget(blocks: PageBlock[], openId: string | null, type: PageBlockType): InsertTarget {
    const fits = (list: BlockListDefinition) => !list.isFixed && list.allowedTypes.includes(type);
    const endOf = (block: PageBlock): InsertTarget | null => {
        const list = blockTypes[block.type].lists?.find(fits);
        return list == null ? null : { address: { parentId: block.id, listKey: list.key }, index: block.lists[list.key]?.length ?? 0, list };
    };
    const path = openId != null ? (findPath(blocks, openId) ?? []) : [];
    const openBlock = path.at(-1);
    const inside = openBlock != null ? endOf(openBlock) : null;
    if (inside != null) {
        return inside;
    }
    for (const block of path.toReversed()) {
        const location = findLocation(blocks, block.id);
        const list = location != null ? listDefinition(location.address, blocks) : null;
        if (location != null && list != null && fits(list)) {
            return { address: location.address, index: location.index + 1, list };
        }
    }
    const pageIndex = path.length > 0 ? blocks.indexOf(path[0]) + 1 : blocks.length;
    const pageTarget = { address: pageListAddress, index: pageIndex, list: pageListDefinition };
    if (fits(pageListDefinition)) {
        return pageTarget;
    }
    const isGroup = (block: PageBlock) => block.type === "contentGroup";
    const group = blocks.slice(0, pageIndex).findLast(isGroup) ?? blocks.find(isGroup);
    return (group != null ? endOf(group) : null) ?? pageTarget;
}

export function mapBlocks(blocks: PageBlock[], update: (block: PageBlock) => PageBlock): PageBlock[] {
    return blocks.map((block) =>
        update({
            ...block,
            lists: Object.fromEntries(Object.entries(block.lists).map(([key, children]) => [key, mapBlocks(children, update)])),
        }),
    );
}

export function updateList(blocks: PageBlock[], { parentId, listKey }: ListAddress, update: (list: PageBlock[]) => PageBlock[]) {
    if (parentId == null) {
        return update(blocks);
    }
    return mapBlocks(blocks, (block) =>
        block.id === parentId ? { ...block, lists: { ...block.lists, [listKey]: update(block.lists[listKey] ?? []) } } : block,
    );
}

export function updateBlock(blocks: PageBlock[], id: string, update: (block: PageBlock) => PageBlock) {
    return mapBlocks(blocks, (block) => (block.id === id ? update(block) : block));
}

/** The blocks from the page down to the block with the ID, or `null` if there is none. */
export function findPath(blocks: PageBlock[], id: string): PageBlock[] | null {
    for (const block of blocks) {
        if (block.id === id) {
            return [block];
        }
        for (const children of Object.values(block.lists)) {
            const path = findPath(children, id);
            if (path != null) {
                return [block, ...path];
            }
        }
    }
    return null;
}

/** The list the block is in and its index there, or `null` if there is none. */
export function findLocation(
    blocks: PageBlock[],
    id: string,
    address: ListAddress = pageListAddress,
): { address: ListAddress; index: number } | null {
    const index = blocks.findIndex((block) => block.id === id);
    if (index >= 0) {
        return { address, index };
    }
    for (const block of blocks) {
        for (const [listKey, children] of Object.entries(block.lists)) {
            const location = findLocation(children, id, { parentId: block.id, listKey });
            if (location != null) {
                return location;
            }
        }
    }
    return null;
}

export function listDefinition({ parentId, listKey }: ListAddress, blocks: PageBlock[]): BlockListDefinition {
    if (parentId == null) {
        return pageListDefinition;
    }
    const parent = findPath(blocks, parentId)?.at(-1);
    return (parent != null ? blockTypes[parent.type].lists?.find(({ key }) => key === listKey) : undefined) ?? pageListDefinition;
}

export function moveInList(blocks: PageBlock[], address: ListAddress, fromIndex: number, toIndex: number) {
    return updateList(blocks, address, (list) => {
        const next = [...list];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
    });
}

/** Moves the block behind another one of its list, or to the top without one. */
export function listBlocks(blocks: PageBlock[], { parentId, listKey }: ListAddress) {
    if (parentId == null) {
        return blocks;
    }
    return findPath(blocks, parentId)?.at(-1)?.lists[listKey] ?? [];
}

/** The blocks of a list that its parent shows, e.g. only as many columns as the layout has. */
export function shownListBlocks(blocks: PageBlock[], address: ListAddress) {
    const parent = address.parentId != null ? findPath(blocks, address.parentId)?.at(-1) : undefined;
    return parent != null ? shownBlocks(parent, listDefinition(address, blocks)) : listBlocks(blocks, address);
}

export function moveAfter(blocks: PageBlock[], address: ListAddress, id: string, previousId: string | undefined) {
    return updateList(blocks, address, (list) => {
        const moved = list.find((block) => block.id === id);
        if (moved == null) {
            return list;
        }
        const next = list.filter((block) => block !== moved);
        next.splice(next.findIndex((block) => block.id === previousId) + 1, 0, moved);
        return next;
    });
}

export function insertIntoList(blocks: PageBlock[], address: ListAddress, index: number, inserted: PageBlock[]) {
    return updateList(blocks, address, (list) => [...list.slice(0, index), ...inserted, ...list.slice(index)]);
}

export interface RemovedBlock {
    address: ListAddress;
    /** The ids of the list's blocks before removing, in order. */
    orderedIds: string[];
    block: PageBlock;
}

/** The types in the groups every view of the blocks shows: the favorites, then the other types by category, each type once. */
export function groupBlockTypes(types: PageBlockType[], favoriteTypes: PageBlockType[]) {
    const favorites = favoriteTypes.filter((type) => types.includes(type));
    const others = types.filter((type) => !favorites.includes(type));
    return [
        { title: "Favorites", types: favorites },
        ...blockCategories.map(({ value, label }) => ({ title: label, types: others.filter((type) => blockTypes[type].category === value) })),
        { title: "Other", types: others.filter((type) => !blockCategories.some(({ value }) => blockTypes[type].category === value)) },
    ].filter((group) => group.types.length > 0);
}

export function toggleFavoriteType(favoriteTypes: PageBlockType[], type: PageBlockType) {
    return favoriteTypes.includes(type) ? favoriteTypes.filter((favorite) => favorite !== type) : [...favoriteTypes, type];
}

/** The types whose name, description, or keywords contain every word. Types whose name starts with the search come first. */
export function matchBlockTypes(types: PageBlockType[], query: string) {
    const text = query.trim().toLowerCase();
    const words = text.split(/\s+/).filter(Boolean);
    const startsWithQuery = (type: PageBlockType) => blockTypes[type].label.toLowerCase().startsWith(text);
    return types
        .filter((type) => {
            const { label, description, keywords = [] } = blockTypes[type];
            const searchText = [label, description, ...keywords].join(" ").toLowerCase();
            return words.every((word) => searchText.includes(word));
        })
        .sort((first, second) => Number(startsWithQuery(second)) - Number(startsWithQuery(first)));
}

/** Removes the blocks of one list and returns where they were, to put them back on undo. */
export function removeFromList(blocks: PageBlock[], address: ListAddress, ids: string[]) {
    const removed: RemovedBlock[] = [];
    const orderedIds = listBlocks(blocks, address).map((block) => block.id);
    const next = updateList(blocks, address, (list) =>
        list.filter((block) => {
            if (ids.includes(block.id)) {
                removed.push({ address, orderedIds, block });
                return false;
            }
            return true;
        }),
    );
    return { blocks: next, removed };
}

/** Puts removed blocks back next to their former neighbors, as the list may have changed since removing them. */
export function restoreRemoved(blocks: PageBlock[], removed: RemovedBlock[]) {
    return removed.reduce(
        (current, { address, orderedIds, block }) =>
            updateList(current, address, (list) => {
                const position = orderedIds.indexOf(block.id);
                const previousIndex = list.findLastIndex(({ id }) => orderedIds.slice(0, position).includes(id));
                const nextIndex = list.findIndex(({ id }) => orderedIds.slice(position + 1).includes(id));
                const index = previousIndex >= 0 ? previousIndex + 1 : Math.max(nextIndex, 0);
                return list.toSpliced(index, 0, block);
            }),
        blocks,
    );
}

/** The wrong values that keep the page from being saved, by field key. Empty fields are fine, see `missingContent`. */
export function getOwnErrors(block: PageBlock): Record<string, string> {
    return blockTypes[block.type].validate?.(block.fields) ?? {};
}

function firstOwnError(block: PageBlock) {
    return Object.values(getOwnErrors(block)).at(0);
}

/** What the website needs to show the block, e.g. "Link missing". Until then, the block can be saved but is left out on the website. */
export function missingContent(block: PageBlock): string | undefined {
    const { fields, lists = [], missing } = blockTypes[block.type];
    const ownMissing = missing?.(block.fields);
    if (ownMissing != null) {
        return ownMissing;
    }
    const errors = getOwnErrors(block);
    for (const { key, label, isNeeded, isShown } of fields) {
        const isEmpty = (block.fields[key] ?? "").trim() === "";
        if (isNeeded && isEmpty && (isShown?.(block.fields) ?? true)) {
            return `${label} missing`;
        }
        if (errors[key] != null) {
            return `${label} not valid`;
        }
    }
    return lists.find((list) => list.missingMessage != null && !shownBlocks(block, list).some(isOnWebsite))?.missingMessage;
}

/** Whether the website shows the block, provided the blocks around it are shown. */
export function isOnWebsite(block: PageBlock): boolean {
    return block.visible && missingContent(block) == null;
}

/** The live blocks the website leaves out because something is missing. */
export function countIncomplete(blocks: PageBlock[]): number {
    return blocks
        .filter((block) => block.visible)
        .reduce((count, block) => {
            const nested = (blockTypes[block.type].lists ?? []).reduce((sum, list) => sum + countIncomplete(shownBlocks(block, list)), 0);
            return count + (missingContent(block) != null ? 1 : 0) + nested;
        }, 0);
}

/**
 * Why the block can't be saved: its own first error, or that blocks inside it have errors. Hidden blocks are never live, so they
 * don't count.
 */
export function blockError(block: PageBlock): string | undefined {
    if (!block.visible) {
        return undefined;
    }
    const ownError = firstOwnError(block);
    if (ownError != null) {
        return ownError;
    }
    const definition = blockTypes[block.type];
    const hasInvalidChild = (definition.lists ?? []).some((list) => shownBlocks(block, list).some((child) => blockError(child) != null));
    return hasInvalidChild ? "Contains blocks with errors" : undefined;
}

/** The first visible block, depth first, that has errors of its own, to open it when saving fails. */
export function findFirstInvalid(blocks: PageBlock[]): PageBlock | undefined {
    for (const block of blocks) {
        if (!block.visible) {
            continue;
        }
        if (firstOwnError(block) != null) {
            return block;
        }
        for (const list of blockTypes[block.type].lists ?? []) {
            const invalid = findFirstInvalid(shownBlocks(block, list));
            if (invalid != null) {
                return invalid;
            }
        }
    }
    return undefined;
}

export function countInvalid(blocks: PageBlock[]): number {
    return blocks.reduce((count, block) => {
        if (!block.visible) {
            return count;
        }
        const own = firstOwnError(block) != null ? 1 : 0;
        const nested = (blockTypes[block.type].lists ?? []).reduce((sum, list) => sum + countInvalid(shownBlocks(block, list)), 0);
        return count + own + nested;
    }, 0);
}

function contentGroup(background: string, content: PageBlock[]) {
    return newBlock("contentGroup", { background }, { content });
}

function space(size: SpaceSize) {
    return newBlock("space", { size });
}

function columns(layout: string, left: PageBlock[], right?: PageBlock[]) {
    return newBlock(
        "columns",
        { count: right == null ? "1" : "2", layout },
        {
            columns: [
                newBlock("column", { name: "Column 1" }, { content: left }),
                newBlock("column", { name: "Column 2" }, { content: right ?? [] }),
            ],
        },
    );
}

export function initialPageBlocks(pageLabel: string): PageBlock[] {
    const hiddenSpace = newBlock("space", { mode: "fixed", height: "40" });
    hiddenSpace.visible = false;
    return [
        contentGroup("Background 1", [
            space("xl"),
            columns(
                "weightedLeft",
                [
                    newBlock("heading", {
                        eyebrow: "Enterprise content management",
                        headline: `${pageLabel}: one content base for all digital channels`,
                    }),
                    space("s"),
                    newBlock("richText", {
                        text: "Websites are no longer the only place where content is used. Content flows into apps, portals, shops, internal systems, and AI applications.\n\nOne shared, structured content base serves all of them.",
                    }),
                ],
                [
                    newBlock("heading", { eyebrow: "", headline: "On this page" }),
                    newBlock("richText", { text: "Open source\nContent & editing\nModules & integrations\nEnterprise" }),
                ],
            ),
            hiddenSpace,
            columns("weightedLeft", [newBlock("media", { "image.damFileId": "home-stage" })]),
            newBlock("anchor", { name: "facts" }),
        ]),
        contentGroup("Background 2", [
            space("xl"),
            newBlock("heading", { eyebrow: "Our approach", headline: "Product thinking on a structural foundation" }),
            space("xs"),
            newBlock(
                "keyFacts",
                {},
                {
                    facts: [
                        newBlock("keyFact", { label: "Clear structure", description: "Architecture instead of workarounds." }),
                        newBlock("keyFact", { label: "Open source", description: "No lock-in, full insight into the code." }),
                        newBlock("keyFact", { label: "Built to last", description: "Maintained for many years, not just launched." }),
                    ],
                },
            ),
            space("xl"),
        ]),
        contentGroup("Background 4", [
            space("l"),
            newBlock("heading", { eyebrow: "Product tour", headline: "See it in action" }),
            newBlock("media", { activeType: "damVideo", "damVideo.damFileId": "library:product-tour" }),
            space("l"),
        ]),
        contentGroup("Background 1", [
            space("l"),
            newBlock("heading", { eyebrow: "", headline: "Let's talk about your project" }),
            newBlock("callToAction", { label: "Get in touch", link: "/contact" }),
            space("l"),
        ]),
    ];
}

/** A block with the blocks it is in, for the outline and the search over all levels. */
export interface OutlineEntry {
    block: PageBlock;
    ancestors: PageBlock[];
}

/** Every block of the page, depth first, with the blocks it is in. Unused columns are left out, as the editor doesn't show them. */
export function outline(blocks: PageBlock[], ancestors: PageBlock[] = []): OutlineEntry[] {
    return blocks.flatMap((block) => [
        { block, ancestors },
        ...(blockTypes[block.type].lists ?? []).flatMap((list) => outline(shownBlocks(block, list), [...ancestors, block])),
    ]);
}

/** The texts a search finds a block by: its type, title, and field values. */
export function blockSearchText(block: PageBlock) {
    const { searchText } = blockTypes[block.type];
    const fieldTexts = searchText != null ? [searchText(block)] : Object.values(block.fields);
    return [blockLabel(block), blockTitle(block), blockSummary(block), ...fieldTexts].join(" ").toLowerCase();
}

/** The blocks that are new or whose own fields or visibility differ from the saved page. */
export function changedBlockIds(blocks: PageBlock[], savedBlocks: PageBlock[]) {
    const saved = new Map(flattenBlocks(savedBlocks).map((block) => [block.id, block]));
    return new Set(
        flattenBlocks(blocks)
            .filter((block) => {
                const savedBlock = saved.get(block.id);
                return (
                    savedBlock == null || savedBlock.visible !== block.visible || JSON.stringify(savedBlock.fields) !== JSON.stringify(block.fields)
                );
            })
            .map((block) => block.id),
    );
}

/** The fields that can be edited right in the preview, by block type. */
export const inlineTextFields: Partial<Record<PageBlockType, string>> = {
    heading: "headline",
    richText: "text",
    keyFact: "label",
    callToAction: "label",
};
