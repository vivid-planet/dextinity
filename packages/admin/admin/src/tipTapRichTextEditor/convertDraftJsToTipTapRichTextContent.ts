import type { JSONContent } from "@tiptap/core";

import { createEmptyTipTapRichTextContent } from "./content";
import { resolveTipTapOptions, type TipTapResolvedOptions, type TipTapRichTextEditorOptions } from "./options";
import type { TipTapResolvedTextBlock, TipTapTextBlockTag } from "./textBlocks";

/**
 * The raw Draft.js content `@dextinity/admin-rte` stores (`convertToRaw()`), declared here so this
 * package doesn't depend on Draft.js.
 */
export interface DraftJsRawContent {
    blocks: Array<{
        text: string;
        type: string;
        depth?: number;
        inlineStyleRanges?: Array<{ offset: number; length: number; style: string }>;
        entityRanges?: Array<{ offset: number; length: number; key: number }>;
    }>;
    entityMap?: Record<string, { type: string; data?: unknown }>;
}

type DraftJsBlock = DraftJsRawContent["blocks"][number];
type Marks = NonNullable<JSONContent["marks"]>;

const inlineStyleToMark: Record<string, { mark: string; option: "bold" | "italic" | "underline" | "strike" | "sup" | "sub" }> = {
    BOLD: { mark: "bold", option: "bold" },
    ITALIC: { mark: "italic", option: "italic" },
    UNDERLINE: { mark: "underline", option: "underline" },
    STRIKETHROUGH: { mark: "strike", option: "strike" },
    SUP: { mark: "superscript", option: "sup" },
    SUB: { mark: "subscript", option: "sub" },
};

const headerTypeToLevel: Record<string, number> = {
    "header-one": 1,
    "header-two": 2,
    "header-three": 3,
    "header-four": 4,
    "header-five": 5,
    "header-six": 6,
};

const listBlockTypeToList: Record<string, { listType: "orderedList" | "bulletList"; option: "orderedList" | "unorderedList" }> = {
    "unordered-list-item": { listType: "bulletList", option: "unorderedList" },
    "ordered-list-item": { listType: "orderedList", option: "orderedList" },
};

function buildInlineContent(
    block: DraftJsBlock,
    { entityMap, resolvedOptions }: { entityMap: DraftJsRawContent["entityMap"]; resolvedOptions: TipTapResolvedOptions },
) {
    // Draft.js counts offsets in code points, not in UTF-16 code units.
    const characters = Array.from(block.text ?? "");
    const characterMarks: Marks[] = characters.map(() => []);

    for (const { offset, length, style } of block.inlineStyleRanges ?? []) {
        const mapping = inlineStyleToMark[style];
        if (!mapping || !resolvedOptions[mapping.option]) {
            continue;
        }
        for (let index = offset; index < Math.min(offset + length, characters.length); index++) {
            if (!characterMarks[index].some((mark) => mark.type === mapping.mark)) {
                characterMarks[index].push({ type: mapping.mark });
            }
        }
    }

    if (resolvedOptions.link) {
        for (const { offset, length, key } of block.entityRanges ?? []) {
            const entity = entityMap?.[key];
            if (entity?.type !== "LINK") {
                continue;
            }
            for (let index = offset; index < Math.min(offset + length, characters.length); index++) {
                characterMarks[index].push({ type: "link", attrs: { data: entity.data } });
            }
        }
    }

    const nodes: JSONContent[] = [];
    for (const [index, character] of characters.entries()) {
        if (character === "\n") {
            // Draft.js stores a soft line break (Shift+Enter) as a newline within the block's text.
            nodes.push({ type: "hardBreak" });
            continue;
        }
        const marks = characterMarks[index];
        const previous = nodes[nodes.length - 1];
        if (previous?.type === "text" && JSON.stringify(previous.marks ?? []) === JSON.stringify(marks)) {
            previous.text += character;
        } else {
            nodes.push(marks.length > 0 ? { type: "text", text: character, marks } : { type: "text", text: character });
        }
    }
    return nodes;
}

function resolveTargetTextBlock(headingLevel: number | undefined, { textBlocks, defaultTextBlock }: TipTapResolvedOptions): TipTapResolvedTextBlock {
    const tag = (headingLevel !== undefined ? `h${headingLevel}` : "p") as TipTapTextBlockTag;
    if (defaultTextBlock.tag === tag) {
        return defaultTextBlock;
    }
    return textBlocks.find((textBlock) => textBlock.tag === tag) ?? defaultTextBlock;
}

function makeTextBlockNode(inlineContent: JSONContent[], textBlock: TipTapResolvedTextBlock): JSONContent {
    const node: JSONContent = {
        type: "textBlock",
        attrs:
            textBlock.defaultStyle !== null ? { textBlock: textBlock.name, textBlockStyle: textBlock.defaultStyle } : { textBlock: textBlock.name },
    };
    if (inlineContent.length > 0) {
        node.content = inlineContent;
    }
    return node;
}

/**
 * Converts the raw Draft.js content of `@dextinity/admin-rte` to the content of a
 * `TipTapRichTextEditor` with the given options, the same way the API's Draft.js migration of the
 * TipTap rich text block does. Use it to switch a field from `@dextinity/admin-rte`, e.g. when
 * loading the form's initial values.
 *
 * A heading becomes the text block with its tag, a list item the item of the list it belongs to, a
 * link entity a link holding the entity's data. Formatting the options disable is dropped and its
 * text kept; list items indented deeper than `listLevelMax` move to the deepest allowed level.
 */
export function convertDraftJsToTipTapRichTextContent(draftContent: DraftJsRawContent, options: TipTapRichTextEditorOptions = {}): JSONContent {
    const resolvedOptions = resolveTipTapOptions(options);
    const topLevel: JSONContent[] = [];

    // Draft.js stores list nesting as a flat sequence of list items carrying a `depth`, while TipTap
    // nests a sub-list inside the `listItem` it belongs to. The stack holds the lists that are
    // currently open, from the outermost level to the level the previous list item was placed on.
    const openLists: Array<{ type: string; items: JSONContent[] }> = [];

    const closeDeepestList = () => {
        const closedList = openLists.pop();
        if (!closedList) {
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

    for (const block of draftContent.blocks) {
        const inlineContent = buildInlineContent(block, { entityMap: draftContent.entityMap, resolvedOptions });
        const listTarget = listBlockTypeToList[block.type];

        if (listTarget && resolvedOptions[listTarget.option]) {
            // A list item may only be indented one level deeper than its predecessor, no matter how large the gap in Draft.js is.
            let level = Math.min(Math.max(block.depth ?? 0, 0), openLists.length);
            if (resolvedOptions.listLevelMax !== undefined) {
                level = Math.min(level, resolvedOptions.listLevelMax - 1);
            }
            while (openLists.length > level + 1) {
                closeDeepestList();
            }
            if (openLists.length === level + 1 && openLists[level].type !== listTarget.listType) {
                closeDeepestList();
            }
            if (openLists.length === level) {
                openLists.push({ type: listTarget.listType, items: [] });
            }
            openLists[openLists.length - 1].items.push({
                type: "listItem",
                content: [makeTextBlockNode(inlineContent, resolveTargetTextBlock(undefined, resolvedOptions))],
            });
            continue;
        }

        while (openLists.length > 0) {
            closeDeepestList();
        }
        topLevel.push(makeTextBlockNode(inlineContent, resolveTargetTextBlock(headerTypeToLevel[block.type], resolvedOptions)));
    }

    while (openLists.length > 0) {
        closeDeepestList();
    }

    return topLevel.length > 0 ? { type: "doc", content: topLevel } : createEmptyTipTapRichTextContent(options);
}
