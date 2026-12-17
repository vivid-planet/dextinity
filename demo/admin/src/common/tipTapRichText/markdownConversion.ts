import type { TipTapRichTextContent, TipTapRichTextEditorOptions } from "@dextinity/admin";
import { marked } from "marked";
import TurndownService from "turndown";

import { createTipTapRichTextHtmlConverter } from "./htmlConversion";

const turndownService = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", emDelimiter: "*" });

// Every list item holds a text block, which would otherwise make every list a loose list.
turndownService.addRule("listItemTextBlock", {
    filter: (node) => node.nodeName === "P" && node.parentNode?.nodeName === "LI",
    replacement: (content, node) => (node.nextSibling ? `${content}\n` : content),
});

/**
 * Converts through HTML, so Markdown holds only what both Markdown and the editor's HTML express: the
 * options must not enable features Markdown has no syntax for, e.g. underline or text alignment.
 */
export function createTipTapRichTextMarkdownConverter(options: TipTapRichTextEditorOptions) {
    const htmlConverter = createTipTapRichTextHtmlConverter(options);

    return {
        toMarkdown: (content: TipTapRichTextContent): string => turndownService.turndown(htmlConverter.toHtml(content)),
        fromMarkdown: (markdown: string): TipTapRichTextContent => htmlConverter.fromHtml(marked.parse(markdown, { async: false })),
    };
}
