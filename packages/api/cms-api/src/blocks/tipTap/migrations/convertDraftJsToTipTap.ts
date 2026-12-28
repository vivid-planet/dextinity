import type { JSONContent } from "@tiptap/core";
import type { ClassConstructor } from "class-transformer";

import type { Block } from "../../block.js";
import type { TipTapResolvedOptions } from "../createTipTapRichTextBlock.js";
import { findTextBlockForTag, type TipTapResolvedStyledNode, type TipTapResolvedTextBlock, type TipTapTextBlockTag } from "../textBlocks.js";

interface DraftJsInlineStyleRange {
    style: string;
    offset: number;
    length: number;
}

interface DraftJsEntityRange {
    key: number;
    offset: number;
    length: number;
}

interface DraftJsBlock {
    key?: string;
    type: string;
    text: string;
    depth?: number;
    inlineStyleRanges?: DraftJsInlineStyleRange[];
    entityRanges?: DraftJsEntityRange[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: Record<string, any>;
}

interface DraftJsEntity {
    type: string;
    mutability?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: any;
}

interface DraftJsContent {
    blocks: DraftJsBlock[];
    entityMap: Record<string, DraftJsEntity>;
}

export function isDraftJsContent(value: unknown): value is DraftJsContent {
    return (
        typeof value === "object" &&
        value !== null &&
        "blocks" in value &&
        Array.isArray((value as DraftJsContent).blocks) &&
        "entityMap" in value &&
        typeof (value as DraftJsContent).entityMap === "object" &&
        (value as DraftJsContent).entityMap !== null
    );
}

interface TextBlockMapping {
    /**
     * Name of the TipTap text block the DraftJS block is converted to. Naming it explicitly keeps
     * the semantic tag of a DraftJS block type that was rendered as a heading (e.g. a custom
     * `headline450` block type rendered as `<h2>`).
     */
    textBlock: string;
    /**
     * TipTap `textBlockStyle` attribute value applied to the converted text block. Leave it out for
     * a text block that offers no styles.
     */
    textBlockStyle?: string;
}

interface ListItemMapping {
    /**
     * The TipTap list the DraftJS block becomes an item of.
     */
    list: "ordered" | "unordered";
    /**
     * TipTap `textBlockStyle` attribute value applied to the item's text block. Must be one of the
     * list's `styles`.
     */
    textBlockStyle: string;
}

interface ConvertOptions {
    resolvedOptions: TipTapResolvedOptions;
    link?: Block | ClassConstructor<object>;
    /**
     * Maps DraftJS block types (e.g. custom `paragraph-small`) to the TipTap text block they are
     * converted to, and to the `textBlockStyle` applied to it. A DraftJS block type that isn't
     * mapped becomes the text block its own type implies: `header-one`…`header-six` keep their
     * heading level, everything else becomes a paragraph.
     */
    textBlockMap?: Record<string, TextBlockMapping>;
    /**
     * Maps custom DraftJS list block types (e.g. `unordered-list-item-small`) to the TipTap list
     * they become items of, and to the `textBlockStyle` applied to the item's text block. Items of
     * the same list stay in one list, whatever their style.
     */
    listItemMap?: Record<string, ListItemMapping>;
    /**
     * Maps DraftJS custom inline style names (e.g. `highlight` from a DraftJS `customInlineStyles`
     * configuration) to TipTap `inlineStyle` mark type values.
     * Matched ranges become `{ type: "inlineStyle", attrs: { type: <mappedValue> } }`.
     */
    inlineStyleMap?: Record<string, string>;
    /**
     * Limits the nesting depth of the generated lists. Draft.js list items that are indented deeper
     * are placed on the deepest allowed level instead.
     */
    listLevelMax?: number;
}

type TipTapMarkOption = "bold" | "italic" | "underline" | "strike" | "sup" | "sub";

const INLINE_STYLE_TO_MARK: Record<string, { mark: string; option: TipTapMarkOption }> = {
    BOLD: { mark: "bold", option: "bold" },
    ITALIC: { mark: "italic", option: "italic" },
    UNDERLINE: { mark: "underline", option: "underline" },
    STRIKETHROUGH: { mark: "strike", option: "strike" },
    SUP: { mark: "superscript", option: "sup" },
    SUB: { mark: "subscript", option: "sub" },
};

const HEADER_TYPE_TO_LEVEL: Record<string, number> = {
    "header-one": 1,
    "header-two": 2,
    "header-three": 3,
    "header-four": 4,
    "header-five": 5,
    "header-six": 6,
};

/**
 * Rejects a configuration in which a DraftJS heading could become either of two text blocks sharing
 * its tag. The conversion would pick the first of them, and it runs once - the DraftJS content is
 * gone afterwards - so the choice has to be written down instead of guessed.
 */
export function assertDraftJsHeadingsAreUnambiguous({
    resolvedOptions,
    textBlockMap = {},
}: {
    resolvedOptions: TipTapResolvedOptions;
    textBlockMap?: Record<string, TextBlockMapping>;
}): void {
    const { textBlocks, defaultTextBlock } = resolvedOptions;

    for (const [draftJsType, level] of Object.entries(HEADER_TYPE_TO_LEVEL)) {
        const tag = `h${level}` as TipTapTextBlockTag;
        if (defaultTextBlock.tag === tag || textBlockMap[draftJsType] !== undefined) {
            continue;
        }

        const textBlocksSharingTag = textBlocks.filter((textBlock) => textBlock.tag === tag);
        if (textBlocksSharingTag.length > 1) {
            const names = textBlocksSharingTag.map((textBlock) => `"${textBlock.name}"`).join(", ");
            throw new Error(
                `The text blocks ${names} share the tag "${tag}", so migrateFromDraftJs cannot tell which one a "${draftJsType}" block becomes. Name it in textBlockMap under "${draftJsType}", or make it the defaultTextBlock.`,
            );
        }
    }
}

/**
 * Builds a document with a single empty text block, matching the target schema's default text block
 * type (a paragraph, or a heading for a heading-only schema).
 */
export function buildEmptyTipTapDoc(resolvedOptions: TipTapResolvedOptions): JSONContent {
    return { type: "doc", content: [makeTextBlockNode([], { textBlock: resolvedOptions.defaultTextBlock })] };
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function createCodePointOffsetToCodeUnitIndex(text: string): (codePointOffset: number) => number {
    const codeUnitIndices: number[] = [];
    for (let index = 0; index < text.length; index += (text.codePointAt(index) ?? 0) > 0xffff ? 2 : 1) {
        codeUnitIndices.push(index);
    }
    codeUnitIndices.push(text.length);
    return (codePointOffset) => codeUnitIndices[clamp(codePointOffset, 0, codeUnitIndices.length - 1)];
}

interface InlineSegment {
    text: string;
    marks: NonNullable<JSONContent["marks"]>;
}

function buildInlineContent({
    block,
    entityMap,
    resolvedOptions,
    hasLink,
    inlineStyleMap,
}: {
    block: DraftJsBlock;
    entityMap: Record<string, DraftJsEntity>;
    resolvedOptions: TipTapResolvedOptions;
    hasLink: boolean;
    inlineStyleMap: Record<string, string>;
}): JSONContent[] {
    const text = block.text ?? "";
    if (text.length === 0) {
        return [];
    }

    const splitPoints = new Set<number>([0, text.length]);
    const toCodeUnitIndex = createCodePointOffsetToCodeUnitIndex(text);

    const styleRanges = (block.inlineStyleRanges ?? []).map((range) => ({
        style: range.style,
        start: toCodeUnitIndex(range.offset),
        end: toCodeUnitIndex(range.offset + range.length),
    }));
    for (const range of styleRanges) {
        splitPoints.add(range.start);
        splitPoints.add(range.end);
    }

    const entityRanges = (block.entityRanges ?? []).map((range) => ({
        key: String(range.key),
        start: toCodeUnitIndex(range.offset),
        end: toCodeUnitIndex(range.offset + range.length),
    }));
    for (const range of entityRanges) {
        splitPoints.add(range.start);
        splitPoints.add(range.end);
    }

    const sortedPoints = Array.from(splitPoints).sort((a, b) => a - b);
    const segments: InlineSegment[] = [];

    for (let i = 0; i < sortedPoints.length - 1; i++) {
        const start = sortedPoints[i];
        const end = sortedPoints[i + 1];
        if (end <= start) {
            continue;
        }

        const segmentText = text.slice(start, end);
        if (segmentText.length === 0) {
            continue;
        }

        const marks: NonNullable<JSONContent["marks"]> = [];

        for (const range of styleRanges) {
            if (range.start <= start && range.end >= end) {
                const mapping = INLINE_STYLE_TO_MARK[range.style];
                if (mapping && resolvedOptions[mapping.option]) {
                    if (!marks.some((mark) => mark.type === mapping.mark)) {
                        marks.push({ type: mapping.mark });
                    }
                } else {
                    const inlineStyleType = inlineStyleMap[range.style];
                    if (inlineStyleType !== undefined) {
                        if (!marks.some((mark) => mark.type === "inlineStyle" && mark.attrs?.type === inlineStyleType)) {
                            marks.push({ type: "inlineStyle", attrs: { type: inlineStyleType } });
                        }
                    }
                }
            }
        }

        if (hasLink) {
            for (const range of entityRanges) {
                if (range.start <= start && range.end >= end) {
                    const entity = entityMap[range.key];
                    if (entity && entity.type === "LINK") {
                        marks.push({ type: "link", attrs: { data: entity.data } });
                    }
                }
            }
        }

        segments.push({ text: segmentText, marks });
    }

    return segments.flatMap((segment) => splitAtomChars(segment.text, segment.marks, resolvedOptions));
}

const NBSP_CHAR = "\u00a0";
const SOFT_HYPHEN_CHAR = "\u00ad";
// DraftJS stores a soft line break (Shift+Enter) as a newline within the block's text.
const LINE_BREAK_CHAR = "\n";

function makeTextNode(text: string, marks: NonNullable<JSONContent["marks"]>): JSONContent {
    const node: JSONContent = { type: "text", text };
    if (marks.length > 0) {
        node.marks = marks;
    }
    return node;
}

function makeAtomNode(type: "nonBreakingSpace" | "softHyphen", marks: NonNullable<JSONContent["marks"]>): JSONContent {
    const node: JSONContent = { type };
    if (marks.length > 0) {
        node.marks = marks;
    }
    return node;
}

// Splits a text segment so each newline becomes a hardBreak node, and each U+00A0/U+00AD
// character (the way the DraftJS RTE persists non-breaking-spaces and soft-hyphens) becomes a
// dedicated TipTap atom node when the corresponding feature is supported. Otherwise the
// characters are preserved as-is inside the surrounding text node. The hardBreak node comes
// with the StarterKit and is always part of the schema.
function splitAtomChars(text: string, marks: NonNullable<JSONContent["marks"]>, resolvedOptions: TipTapResolvedOptions): JSONContent[] {
    const { nonBreakingSpace, softHyphen } = resolvedOptions;

    const hasAtomChars =
        text.includes(LINE_BREAK_CHAR) || (nonBreakingSpace && text.includes(NBSP_CHAR)) || (softHyphen && text.includes(SOFT_HYPHEN_CHAR));
    if (!hasAtomChars) {
        return text.length === 0 ? [] : [makeTextNode(text, marks)];
    }

    const nodes: JSONContent[] = [];
    let buffer = "";
    const flushBuffer = () => {
        if (buffer.length > 0) {
            nodes.push(makeTextNode(buffer, marks));
            buffer = "";
        }
    };

    for (const char of text) {
        if (char === LINE_BREAK_CHAR) {
            flushBuffer();
            nodes.push({ type: "hardBreak" });
        } else if (char === NBSP_CHAR && nonBreakingSpace) {
            flushBuffer();
            nodes.push(makeAtomNode("nonBreakingSpace", marks));
        } else if (char === SOFT_HYPHEN_CHAR && softHyphen) {
            flushBuffer();
            nodes.push(makeAtomNode("softHyphen", marks));
        } else {
            buffer += char;
        }
    }
    flushBuffer();
    return nodes;
}

/**
 * The text block a DraftJS block is converted to: the one `textBlockMap` names, or the one carrying
 * the tag the DraftJS block type implies. Several text blocks may carry that tag, so the default
 * text block wins over the first of them - `assertDraftJsHeadingsAreUnambiguous` rejects the
 * configurations that leaves undecided.
 */
function resolveTargetTextBlock({
    name,
    headingLevel,
    resolvedOptions,
}: {
    name?: string;
    headingLevel?: number;
    resolvedOptions: TipTapResolvedOptions;
}): TipTapResolvedTextBlock {
    const { textBlocks, defaultTextBlock } = resolvedOptions;
    if (name !== undefined) {
        const byName = textBlocks.find((textBlock) => textBlock.name === name);
        if (byName) {
            return byName;
        }
    }
    const tag: TipTapTextBlockTag = headingLevel !== undefined ? (`h${headingLevel}` as TipTapTextBlockTag) : "p";
    if (defaultTextBlock.tag === tag) {
        return defaultTextBlock;
    }
    return findTextBlockForTag({ tag, textBlocks }) ?? defaultTextBlock;
}

function makeTextBlockNode(
    inlineContent: JSONContent[],
    { styledNode, textBlock, textBlockStyle }: { styledNode?: TipTapResolvedStyledNode; textBlock: TipTapResolvedTextBlock; textBlockStyle?: string },
): JSONContent {
    const node: JSONContent = { type: "textBlock", attrs: { textBlock: textBlock.name } };

    // A list item's text block draws its style from the list, not from its own text block.
    const style = textBlockStyle ?? (styledNode ?? textBlock).defaultStyle ?? undefined;
    if (style !== undefined) {
        node.attrs = { ...node.attrs, textBlockStyle: style };
    }
    if (inlineContent.length > 0) {
        node.content = inlineContent;
    }
    return node;
}

function makeListItem({
    inlineContent,
    resolvedOptions,
    list,
    textBlockStyle,
}: {
    inlineContent: JSONContent[];
    resolvedOptions: TipTapResolvedOptions;
    list: TipTapResolvedStyledNode;
    textBlockStyle?: string;
}): JSONContent {
    return {
        type: "listItem",
        content: [makeTextBlockNode(inlineContent, { styledNode: list, textBlock: resolveTargetTextBlock({ resolvedOptions }), textBlockStyle })],
    };
}

type ListType = "orderedList" | "bulletList";

interface ListTarget {
    listType: ListType;
    option: "orderedList" | "unorderedList";
}

const LIST_TARGETS: Record<ListItemMapping["list"], ListTarget> = {
    unordered: { listType: "bulletList", option: "unorderedList" },
    ordered: { listType: "orderedList", option: "orderedList" },
};

const LIST_BLOCK_TYPE_TO_LIST: Record<string, ListTarget> = {
    "unordered-list-item": LIST_TARGETS.unordered,
    "ordered-list-item": LIST_TARGETS.ordered,
};

function isBuiltInDraftJsListBlockType(draftJsBlockType: string): boolean {
    return Object.hasOwn(LIST_BLOCK_TYPE_TO_LIST, draftJsBlockType);
}

/**
 * Rejects mappings to a text block, list or list style that isn't configured.
 */
export function assertDraftJsMappingsMatchOptions({
    resolvedOptions,
    textBlockMap = {},
    listItemMap = {},
}: Pick<ConvertOptions, "resolvedOptions" | "textBlockMap" | "listItemMap">): void {
    for (const [draftJsBlockType, { textBlock }] of Object.entries(textBlockMap)) {
        // A name that doesn't exist would convert the content to whichever text block shares the
        // DraftJS block's tag instead - silently, and only once, since the DraftJS content is gone afterwards.
        if (!resolvedOptions.textBlocks.some((configured) => configured.name === textBlock)) {
            throw new Error(`textBlockMap maps "${draftJsBlockType}" to the text block "${textBlock}", which is not configured`);
        }
    }

    for (const [draftJsBlockType, { list, textBlockStyle }] of Object.entries(listItemMap)) {
        if (isBuiltInDraftJsListBlockType(draftJsBlockType)) {
            throw new Error(
                `listItemMap maps the built-in list type "${draftJsBlockType}", which is converted to its list already. Give the list a defaultStyle instead.`,
            );
        }
        if (textBlockMap[draftJsBlockType] !== undefined) {
            throw new Error(`"${draftJsBlockType}" is mapped in both textBlockMap and listItemMap`);
        }
        // Like an unknown text block name, a disabled list or an unknown style would lose the list
        // item's structure or style silently, and only once.
        const resolvedList = resolvedOptions[LIST_TARGETS[list].option];
        if (!resolvedList) {
            throw new Error(`listItemMap maps "${draftJsBlockType}" to the ${list} list, which is disabled`);
        }
        if (!resolvedList.styles.some((style) => style.name === textBlockStyle)) {
            throw new Error(`listItemMap maps "${draftJsBlockType}" to the style "${textBlockStyle}", which the ${list} list doesn't offer`);
        }
    }
}

interface OpenList {
    type: ListType;
    items: JSONContent[];
}

export function convertDraftJsToTipTap(draftContent: DraftJsContent | undefined | null, options: ConvertOptions): JSONContent {
    const resolvedOptions = options.resolvedOptions;

    if (!draftContent || !Array.isArray(draftContent.blocks) || draftContent.blocks.length === 0) {
        return buildEmptyTipTapDoc(resolvedOptions);
    }

    const hasLink = !!options.link;
    const textBlockMap = options.textBlockMap ?? {};
    const listItemMap = options.listItemMap ?? {};
    const inlineStyleMap = options.inlineStyleMap ?? {};
    const entityMap = draftContent.entityMap ?? {};
    const maxListLevels = options.listLevelMax !== undefined ? Math.max(options.listLevelMax, 1) : undefined;

    const topLevel: JSONContent[] = [];

    // Draft.js stores list nesting as a flat sequence of list items carrying a `depth`, while TipTap
    // nests a sub-list inside the `listItem` it belongs to. The stack holds the lists that are
    // currently open, from the outermost level to the level the previous list item was placed on.
    const openLists: OpenList[] = [];

    const closeDeepestList = () => {
        const closedList = openLists.pop();
        if (!closedList || closedList.items.length === 0) {
            return;
        }

        const list: JSONContent = { type: closedList.type, content: closedList.items };
        const parentList = openLists[openLists.length - 1];
        if (parentList) {
            const parentItem = parentList.items[parentList.items.length - 1];
            parentItem.content = [...(parentItem.content ?? []), list];
        } else {
            topLevel.push(list);
        }
    };

    const flushLists = () => {
        while (openLists.length > 0) {
            closeDeepestList();
        }
    };

    const addListItem = ({
        listType,
        depth,
        inlineContent,
        list,
        textBlockStyle,
    }: {
        listType: ListType;
        depth: number;
        inlineContent: JSONContent[];
        list: TipTapResolvedStyledNode;
        textBlockStyle?: string;
    }) => {
        // A list item may only be indented one level deeper than its predecessor, no matter how
        // large the gap in Draft.js is. `listLevelMax` limits the nesting further.
        let level = Math.min(Math.max(depth, 0), openLists.length);
        if (maxListLevels !== undefined) {
            level = Math.min(level, maxListLevels - 1);
        }

        while (openLists.length > level + 1) {
            closeDeepestList();
        }
        if (openLists.length === level + 1 && openLists[level].type !== listType) {
            closeDeepestList();
        }
        if (openLists.length === level) {
            openLists.push({ type: listType, items: [] });
        }

        openLists[openLists.length - 1].items.push(makeListItem({ inlineContent, resolvedOptions, list, textBlockStyle }));
    };

    for (const block of draftContent.blocks) {
        const inlineContent = buildInlineContent({ block, entityMap, resolvedOptions, hasLink, inlineStyleMap });

        const listItemMapping = listItemMap[block.type];
        const listTarget = LIST_BLOCK_TYPE_TO_LIST[block.type] ?? (listItemMapping ? LIST_TARGETS[listItemMapping.list] : undefined);
        const list = listTarget ? resolvedOptions[listTarget.option] : false;
        if (listTarget && list) {
            addListItem({
                listType: listTarget.listType,
                depth: block.depth ?? 0,
                inlineContent,
                list,
                textBlockStyle: listItemMapping?.textBlockStyle,
            });
            continue;
        }

        flushLists();

        const mapping = textBlockMap[block.type];

        topLevel.push(
            makeTextBlockNode(inlineContent, {
                textBlock: resolveTargetTextBlock({
                    name: mapping?.textBlock,
                    headingLevel: HEADER_TYPE_TO_LEVEL[block.type],
                    resolvedOptions,
                }),
                textBlockStyle: mapping?.textBlockStyle,
            }),
        );
    }

    flushLists();

    if (topLevel.length === 0) {
        return buildEmptyTipTapDoc(resolvedOptions);
    }

    return { type: "doc", content: topLevel };
}

export function buildStrippedTipTapDoc(draftContent: DraftJsContent | undefined | null, resolvedOptions: TipTapResolvedOptions): JSONContent {
    if (!draftContent || !Array.isArray(draftContent.blocks) || draftContent.blocks.length === 0) {
        return buildEmptyTipTapDoc(resolvedOptions);
    }

    const content: JSONContent[] = draftContent.blocks.map((block) => {
        const text = block.text ?? "";
        return makeTextBlockNode(text.length === 0 ? [] : [{ type: "text", text }], { textBlock: resolvedOptions.defaultTextBlock });
    });

    if (content.length === 0) {
        return buildEmptyTipTapDoc(resolvedOptions);
    }

    return { type: "doc", content };
}

export type { ConvertOptions, DraftJsContent, ListItemMapping, TextBlockMapping };
