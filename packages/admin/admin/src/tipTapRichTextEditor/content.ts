import type { JSONContent } from "@tiptap/core";

import { resolveTipTapOptions, type TipTapRichTextEditorOptions } from "./options";

/**
 * The content of an empty editor: a single text block of the default text block type.
 */
export function createEmptyTipTapRichTextContent(options: TipTapRichTextEditorOptions = {}): JSONContent {
    const { defaultTextBlock } = resolveTipTapOptions(options);
    return { type: "doc", content: [{ type: "textBlock", attrs: { textBlock: defaultTextBlock.name } }] };
}

const containerNodeTypes = ["doc", "orderedList", "bulletList", "listItem"];

const hasContent = (content: JSONContent): boolean =>
    content.type === "textBlock"
        ? (content.content?.length ?? 0) > 0
        : content.type === undefined || containerNodeTypes.includes(content.type)
          ? (content.content ?? []).some(hasContent)
          : true;

export function isTipTapRichTextEmpty(content: JSONContent): boolean {
    return !hasContent(content);
}
