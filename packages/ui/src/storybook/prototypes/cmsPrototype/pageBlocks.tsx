import type { ReactNode } from "react";

import type { BlockPickerCategory } from "../../../components/blockPicker/BlockPicker";
import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { findImage } from "./blockAssets";
import { completeCallToAction, createCallToActionFields, linkPrefix, missingCallToAction, validateCallToAction } from "./callToActionBlock";
import type { Asset } from "./cmsData";
import { columnCount, columnLayout, defaultColumnLayouts } from "./columnsBlock";
import { anchorNameError, createContentGroupFields, groupMediaPrefix, groupSummary, groupThumbnail, validateContentGroup } from "./contentGroupBlock";
import { pickFields, prefixFields } from "./fieldPrefix";
import { groupAnchorPrefix, linkKeys, linkSummary } from "./linkBlock";
import { activeMediaType, createMediaFields, mediaSourceKeys, mediaSummary, mediaThumbnail, missingMedia, validateMedia } from "./mediaBlock";
import { bulletList, paragraphs, plainText } from "./richText";

export type PageBlockType =
    | "contentGroup"
    | "space"
    | "heading"
    | "richText"
    | "columns"
    | "column"
    | "media"
    | "keyFacts"
    | "keyFact"
    | "callToActionList"
    | "callToAction"
    | "anchor";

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

/** What a rich text allows: a headline is one line with highlights, a text has everything. */
export type RichTextVariant = "eyebrow" | "headline" | "text" | "description";

export type BlockFieldDefinition = FieldDefinitionBase &
    (
        | { kind: "text" }
        | { kind: "richText"; variant: RichTextVariant }
        | { kind: "icon" }
        | { kind: "select" | "segmented"; options: { value: string; label: string; icon?: ReactNode }[] }
    );

export interface BlockListDefinition {
    key: string;
    label: string;
    /** What the list's texts call an entry: "block" in lists that take several kinds. */
    itemNoun: "block" | "column" | "fact" | "button";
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
    /** The block's own text as its title in the block list, instead of its type. */
    title?: (block: PageBlock) => string | undefined;
    /** Opens the first item after adding the block, because the block is empty without it. */
    opensFirstItem?: boolean;
    /** The details below the title in the block list, e.g. the image's file name. */
    summary: (block: PageBlock) => string | undefined;
    /** What a search finds the block by besides its title and summary, instead of all its fields. */
    searchText?: (block: PageBlock) => string;
    /** What is missing for the website, for blocks with their own fields. */
    missing?: (fields: Record<string, string>) => string | undefined;
    /** Finds wrong values, by field key. Empty fields aren't wrong. */
    validate?: (fields: Record<string, string>) => Record<string, string>;
    /** Tidies up typed values, as leaving their field does. */
    complete?: (fields: Record<string, string>) => Record<string, string>;
}

export type PreviewDevice = "desktop" | "tablet" | "mobile";

export const previewDevices: { value: PreviewDevice; label: string; icon: IconName }[] = [
    { value: "mobile", label: "Mobile", icon: "device-phone" },
    { value: "tablet", label: "Tablet", icon: "device-tablet" },
    { value: "desktop", label: "Desktop", icon: "device-desktop" },
];

const spaceSteps = [
    { value: "d100", heights: { mobile: 4, tablet: 6, desktop: 8 } },
    { value: "d200", heights: { mobile: 8, tablet: 12, desktop: 16 } },
    { value: "d300", heights: { mobile: 12, tablet: 16, desktop: 20 } },
    { value: "d400", heights: { mobile: 16, tablet: 24, desktop: 32 } },
    { value: "d500", heights: { mobile: 24, tablet: 32, desktop: 40 } },
    { value: "d600", heights: { mobile: 32, tablet: 48, desktop: 64 } },
    { value: "d700", heights: { mobile: 48, tablet: 64, desktop: 80 } },
    { value: "d800", heights: { mobile: 64, tablet: 96, desktop: 120 } },
    { value: "d900", heights: { mobile: 72, tablet: 120, desktop: 180 } },
] as const;

export type SpaceSize = (typeof spaceSteps)[number]["value"];

/**
 * The spacing scale of the sample site's design system, in px per device. The website applies it through its breakpoints, the
 * editor's preview through the previewed device.
 */
export const spacingScale: { value: SpaceSize; label: string; heights: Record<PreviewDevice, number> }[] = spaceSteps.map((step) => ({
    ...step,
    label: step.value.slice(1),
}));

export const fixedSpaceHeight = { min: 0, sliderMax: 200, max: 400, step: 4 };

export function spaceStep(fields: Record<string, string>) {
    return spacingScale.find(({ value }) => value === fields.size) ?? spacingScale[4];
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

const textAlignments: { value: string; label: string; icon: ReactNode }[] = [
    { value: "left", label: "Left", icon: <Icon name="align-left" /> },
    { value: "center", label: "Center", icon: <Icon name="align-center" /> },
    { value: "right", label: "Right", icon: <Icon name="align-right" /> },
    { value: "justify", label: "Justify", icon: <Icon name="align-justify" /> },
];

/** The headline's sizes with their font size on desktop. */
export const headlineSizes = [
    { value: "size600", label: "600", fontSize: 40 },
    { value: "size550", label: "550", fontSize: 34 },
    { value: "size500", label: "500", fontSize: 30 },
    { value: "size450", label: "450", fontSize: 26 },
    { value: "size400", label: "400", fontSize: 22 },
    { value: "size350", label: "350", fontSize: 18 },
];

const contentTypes: PageBlockType[] = ["space", "heading", "richText", "columns", "media", "keyFacts", "callToActionList", "anchor"];
const columnContentTypes: PageBlockType[] = ["space", "heading", "richText", "media", "callToActionList", "anchor"];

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
        // The background decides about the other fields, see ContentGroupFields
        fields: [],
        lists: [{ key: "content", label: "Content", itemNoun: "block", allowedTypes: contentTypes }],
        create: () => ({ fields: createContentGroupFields(), lists: { content: [] } }),
        summary: (block) => groupSummary(block.fields),
        validate: validateContentGroup,
        searchText: (block) => `${groupSummary(block.fields) ?? ""} ${block.fields.anchorName}`,
    },
    space: {
        label: "Space",
        description: "Vertical space between blocks",
        icon: <Icon name="maximize" />,
        category: "layout",
        keywords: ["spacer", "gap", "distance"],
        // The space edits its fields with its own controls, see SpaceFields
        fields: [],
        create: () => ({ fields: { mode: "dynamic", size: "d500", height: "40" }, lists: {} }),
        summary: (block) => spaceSummary(block.fields),
    },
    heading: {
        label: "Heading",
        description: "A title with an optional eyebrow above it",
        icon: <Icon name="heading" />,
        category: "text",
        keywords: ["title", "headline"],
        fields: [
            { key: "eyebrow", label: "Eyebrow", kind: "richText", variant: "eyebrow" },
            { key: "headline", label: "Headline", kind: "richText", variant: "headline", isNeeded: true },
            {
                key: "htmlTag",
                label: "Level",
                description: "The outline for screen readers and search engines. It doesn’t change the look.",
                kind: "select",
                options: ["1", "2", "3", "4", "5", "6"].map((level) => ({ value: `h${level}`, label: `Heading ${level}` })),
            },
            {
                key: "size",
                label: "Size",
                kind: "select",
                options: headlineSizes.map(({ value, label, fontSize }) => ({ value, label: `${label} · ${fontSize} px on desktop` })),
            },
            { key: "textAlignment", label: "Alignment", kind: "segmented", options: textAlignments.slice(0, 2) },
        ],
        create: () => ({ fields: { eyebrow: "", headline: "", htmlTag: "h2", size: "size600", textAlignment: "left" }, lists: {} }),
        title: (block) => firstLine(plainText(block.fields.headline)),
        summary: (block) => [block.fields.htmlTag.toUpperCase(), plainText(block.fields.eyebrow)].filter(Boolean).join(" · "),
        searchText: (block) => plainText(block.fields.eyebrow + block.fields.headline),
    },
    richText: {
        label: "Rich text",
        description: "Paragraphs, headings, lists, and links",
        icon: <Icon name="paragraph" />,
        category: "text",
        keywords: ["text", "paragraph", "list"],
        fields: [
            { key: "text", label: "Text", kind: "richText", variant: "text", isNeeded: true },
            { key: "textAlignment", label: "Alignment", kind: "segmented", options: textAlignments },
        ],
        create: () => ({ fields: { text: "", textAlignment: "left" }, lists: {} }),
        title: (block) => firstLine(plainText(block.fields.text)),
        summary: () => undefined,
        searchText: (block) => plainText(block.fields.text),
    },
    columns: {
        label: "Columns",
        description: "Blocks in one or two columns",
        icon: <Icon name="columns-3" />,
        category: "layout",
        keywords: ["grid", "layout"],
        // The layouts are chosen by their picture, see ColumnsFields
        fields: [],
        lists: [
            {
                key: "columns",
                label: "Content",
                itemNoun: "column",
                allowedTypes: ["column"],
                isFixed: true,
                shownCount: (fields) => columnCount(fields.layout),
            },
        ],
        create: () => ({
            fields: { layout: defaultColumnLayouts[2] },
            lists: { columns: [newBlock("column", { name: "Column 1" }), newBlock("column", { name: "Column 2" })] },
        }),
        summary: (block) => `${columnCount(block.fields.layout) === 1 ? "One column" : "Two columns"} · ${columnLayout(block.fields.layout).label}`,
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
        lists: [{ key: "facts", label: "Facts", itemNoun: "fact", allowedTypes: ["keyFact"], missingMessage: "No finished fact" }],
        create: () => ({ fields: {}, lists: { facts: [newBlock("keyFact")] } }),
        opensFirstItem: true,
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
            { key: "icon", label: "Icon", kind: "icon" },
            { key: "fact", label: "Fact", description: "Short and large, e.g. a number", kind: "text", isNeeded: true },
            { key: "label", label: "Label", kind: "text" },
            { key: "description", label: "Description", kind: "richText", variant: "description" },
        ],
        create: () => ({ fields: { icon: "", fact: "", label: "", description: "" }, lists: {} }),
        // A fact without a number has just a label, and the other way round
        missing: ({ fact, label }) => (fact.trim() === "" && label.trim() === "" ? "Fact or label missing" : undefined),
        title: (block) => [block.fields.fact, block.fields.label].filter((text) => text.trim() !== "").join(" · ") || undefined,
        summary: (block) => firstLine(plainText(block.fields.description)),
        searchText: (block) => `${block.fields.fact} ${block.fields.label} ${plainText(block.fields.description)}`,
    },
    callToActionList: {
        label: "Call to Action (Button)",
        description: "One or more buttons that lead to the next step",
        icon: <Icon name="arrow-right" />,
        category: "navigation",
        keywords: ["button", "link", "cta"],
        fields: [{ key: "alignment", label: "Alignment", kind: "segmented", options: textAlignments.slice(0, 3) }],
        lists: [{ key: "callToActions", label: "Buttons", itemNoun: "button", allowedTypes: ["callToAction"], missingMessage: "No finished button" }],
        create: () => ({ fields: { alignment: "left" }, lists: { callToActions: [newBlock("callToAction")] } }),
        opensFirstItem: true,
        title: (block) =>
            block.lists.callToActions
                .map((button) => button.fields.text.trim())
                .filter((text) => text !== "")
                .join(", ") || undefined,
        summary: (block) => {
            const count = block.lists.callToActions.length;
            return count === 1 ? "1 button" : `${count} buttons`;
        },
        searchText: () => "",
    },
    callToAction: {
        label: "Button",
        description: "A button with a link",
        icon: <Icon name="arrow-right" />,
        // The variant and the icon are chosen by their look, see CallToActionFields
        fields: [],
        create: () => ({ fields: createCallToActionFields(), lists: {} }),
        missing: missingCallToAction,
        validate: validateCallToAction,
        complete: completeCallToAction,
        title: (block) => firstLine(block.fields.text),
        summary: (block) => linkSummary(pickFields(block.fields, linkPrefix)),
        searchText: (block) => linkSummary(pickFields(block.fields, linkPrefix)) ?? "",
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
        validate: (fields): Record<string, string> => {
            const error = anchorNameError(fields.name);
            return error != null ? { name: error } : {};
        },
    },
};

export function createBlock(type: PageBlockType): PageBlock {
    return newBlock(type);
}

export function wrapInContentGroup(block: PageBlock) {
    return newBlock("contentGroup", {}, { content: [block] });
}

const anchorNameKeys: Partial<Record<PageBlockType, string>> = { anchor: "name", contentGroup: "anchorName" };

function anchorName(block: PageBlock) {
    const key = anchorNameKeys[block.type];
    return key != null ? (block.fields[key] ?? "").trim() : "";
}

export function isAnchorNameTaken(blocks: PageBlock[], blockId: string, name: string) {
    return name.trim() !== "" && flattenBlocks(blocks).some((block) => block.id !== blockId && anchorName(block) === name.trim());
}

/**
 * Copies of the blocks, to add them to the page. They get new IDs, and anchor names the page doesn't have yet. Blocks that were cut keep
 * their IDs unless the page has them, so links to them still work.
 */
export function copyBlocks(blocks: PageBlock[], pageBlocks: PageBlock[], { wereCut = false } = {}): PageBlock[] {
    const existing = flattenBlocks(pageBlocks);
    const ids = new Set(existing.map((block) => block.id));
    const names = new Set(existing.map(anchorName));
    function freeName(name: string) {
        let next = name;
        for (let number = 2; names.has(next); number++) {
            next = `${name}-${number}`;
        }
        names.add(next);
        return next;
    }
    function copy(block: PageBlock): PageBlock {
        const nameKey = anchorNameKeys[block.type];
        const name = anchorName(block);
        return {
            ...block,
            id: wereCut && !ids.has(block.id) ? block.id : crypto.randomUUID(),
            fields: nameKey != null && name !== "" ? { ...block.fields, [nameKey]: freeName(name) } : block.fields,
            lists: Object.fromEntries(Object.entries(block.lists).map(([key, children]) => [key, children.map(copy)])),
        };
    }
    return blocks.map(copy);
}

/** The blocks without those with the IDs, at any level. */
export function withoutBlocks(blocks: PageBlock[], ids: string[]): PageBlock[] {
    return blocks
        .filter((block) => !ids.includes(block.id))
        .map((block) => ({
            ...block,
            lists: Object.fromEntries(Object.entries(block.lists).map(([key, children]) => [key, withoutBlocks(children, ids)])),
        }));
}

/** The blocks with values still being typed tidied up, for saving. */
export function completeBlocks(blocks: PageBlock[]) {
    return mapBlocks(blocks, (block) => {
        const { complete } = blockTypes[block.type];
        return complete != null ? { ...block, fields: complete(block.fields) } : block;
    });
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
    const ownTitle = blockTypes[block.type].title?.(block);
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
    const groupImage = block.type === "contentGroup" ? groupThumbnail(block.fields) : undefined;
    if (groupImage != null) {
        return groupImage;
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
    // A block that says itself what is missing also knows which of its fields it needs
    for (const { key, label, isNeeded, isShown } of missing == null ? fields : []) {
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

/** The groups of the sample page keep their ID, so links from other pages find them. */
function contentGroup(id: string, fields: Record<string, string>, content: PageBlock[]): PageBlock {
    return { ...newBlock("contentGroup", fields, { content }), id };
}

function space(size: SpaceSize) {
    return newBlock("space", { size });
}

function heading(headline: string, { eyebrow = "", ...fields }: Record<string, string> = {}) {
    return newBlock("heading", { headline: paragraphs(headline), eyebrow: eyebrow !== "" ? paragraphs(eyebrow) : "", ...fields });
}

function button(text: string, fields: Record<string, string>, link: Record<string, string>) {
    return newBlock("callToAction", { text, ...fields, ...prefixFields(link, linkPrefix) });
}

function columns(layout: string, left: PageBlock[], right: PageBlock[] = []) {
    return newBlock(
        "columns",
        { layout },
        {
            columns: [newBlock("column", { name: "Column 1" }, { content: left }), newBlock("column", { name: "Column 2" }, { content: right })],
        },
    );
}

function keyFact(icon: string, fact: string, label: string, description: string) {
    return newBlock("keyFact", { icon, fact, label, description: paragraphs(description) });
}

export function initialPageBlocks(pageLabel: string): PageBlock[] {
    const hiddenSpace = newBlock("space", { mode: "fixed", height: "40" });
    hiddenSpace.visible = false;
    return [
        contentGroup("group-introduction", { backgroundColor: "background1" }, [
            space("d800"),
            columns(
                "12-6",
                [
                    heading(`${pageLabel}: one content base for all digital channels`, { eyebrow: "Enterprise content management", htmlTag: "h1" }),
                    space("d400"),
                    newBlock("richText", {
                        text: paragraphs(
                            "Websites are no longer the only place where content is used. Content flows into apps, portals, shops, internal systems, and AI applications.",
                            "One shared, structured content base serves all of them.",
                        ),
                    }),
                ],
                [
                    heading("On this page", { size: "size400" }),
                    newBlock("richText", { text: bulletList("Open source", "Content & editing", "Modules & integrations", "Enterprise") }),
                ],
            ),
            hiddenSpace,
            columns("2-20-2", [newBlock("media", { "image.damFileId": "home-stage" })]),
            newBlock("anchor", { name: "facts" }),
        ]),
        contentGroup("group-approach", { backgroundColor: "background2" }, [
            space("d800"),
            heading("Product thinking on a structural foundation", { eyebrow: "Our approach", size: "size500" }),
            space("d200"),
            newBlock(
                "keyFacts",
                {},
                {
                    facts: [
                        keyFact("icon-structure", "1", "Content base", "Architecture instead of workarounds."),
                        keyFact("icon-open", "100 %", "Open source", "No lock-in, full insight into the code."),
                        keyFact("icon-shield", "10+ years", "Built to last", "Maintained for many years, not just launched."),
                    ],
                },
            ),
            space("d800"),
        ]),
        contentGroup("group-tour", { backgroundColor: "background4" }, [
            space("d700"),
            heading("See it in action", { eyebrow: "Product tour", size: "size500" }),
            newBlock("media", { activeType: "damVideo", "damVideo.damFileId": "library:product-tour" }),
            space("d700"),
        ]),
        contentGroup(
            "group-contact",
            {
                backgroundColor: "media",
                overlay: "60",
                anchorName: "contact",
                ...prefixFields({ "image.damFileId": "home-stage" }, groupMediaPrefix),
            },
            [
                space("d800"),
                heading("Let's talk about your project", { size: "size500", textAlignment: "center" }),
                newBlock(
                    "callToActionList",
                    { alignment: "center" },
                    {
                        callToActions: [
                            button("Get in touch", { icon: "arrow-right", iconPosition: "Right" }, { [linkKeys.targetPage]: "contact" }),
                            button(
                                "Our approach",
                                { variant: "secondary" },
                                { [linkKeys.targetPage]: "products", [linkKeys.targetPageAnchor]: `${groupAnchorPrefix}group-approach` },
                            ),
                        ],
                    },
                ),
                space("d800"),
            ],
        ),
    ];
}

export interface PageAnchor {
    /** What a link keeps: the name of an anchor block, or the group's ID, so another heading or name doesn't break the link. */
    value: string;
    label: string;
    type: "contentGroup" | "anchor";
    /** The part of the URL after the #, if it is a readable one. */
    name?: string;
}

/** The blocks the website can show, depth first: without hidden blocks and unused columns, and what is inside them. */
function visibleBlocks(blocks: PageBlock[]): PageBlock[] {
    return blocks
        .filter((block) => block.visible)
        .flatMap((block) => [block, ...(blockTypes[block.type].lists ?? []).flatMap((list) => visibleBlocks(shownBlocks(block, list)))]);
}

/** Where links can lead to on the page: every content group, by its own title, and the anchor blocks. */
export function pageAnchors(blocks: PageBlock[]): PageAnchor[] {
    const visible = visibleBlocks(blocks);
    const labels = new Set<string>();
    const groups = visible
        .filter((block) => block.type === "contentGroup")
        .map((block, index): PageAnchor => {
            const title = blockTitle(block);
            const name = title === blockLabel(block) ? `${title} ${index + 1}` : title;
            let label = name;
            for (let number = 2; labels.has(label); number++) {
                label = `${name} (${number})`;
            }
            labels.add(label);
            return { value: `${groupAnchorPrefix}${block.id}`, label, type: "contentGroup", name: block.fields.anchorName || undefined };
        });
    // A name used twice leads to the first place
    const names = new Set(visible.filter((block) => block.type === "anchor").map(anchorName));
    names.delete("");
    return [...groups, ...[...names].map((name): PageAnchor => ({ value: name, label: `#${name}`, type: "anchor", name }))];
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

/** The texts that can be edited right in the preview, by block type. A double click beside them edits the first one. */
export const inlineTextFields: Partial<Record<PageBlockType, { key: string; label: string; richText?: "line" | "blocks" }[]>> = {
    heading: [
        { key: "headline", label: "Headline", richText: "line" },
        { key: "eyebrow", label: "Eyebrow", richText: "line" },
    ],
    richText: [{ key: "text", label: "Text", richText: "blocks" }],
    keyFact: [
        { key: "fact", label: "Fact" },
        { key: "label", label: "Label" },
        { key: "description", label: "Description", richText: "line" },
    ],
    callToAction: [{ key: "text", label: "Button text" }],
};
