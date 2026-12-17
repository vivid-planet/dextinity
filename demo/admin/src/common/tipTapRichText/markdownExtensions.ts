import { getTipTapRichTextExtensions, type TipTapRichTextContent, type TipTapRichTextEditorOptions, type TipTapTextBlock } from "@dextinity/admin";
import { Extension, type Extensions, type JSONContent, Mark, Node } from "@tiptap/core";
import { ListItem } from "@tiptap/extension-list";
import { Markdown } from "@tiptap/markdown";

import type { UrlLinkData } from "./UrlLinkForm";

const headingLevelOf = (textBlock: TipTapTextBlock) => (textBlock.tag === "p" ? undefined : Number(textBlock.tag.slice(1)));

// TipTap's list item parses its content into paragraphs, which the editor stores as text blocks.
const paragraphsToTextBlocks = (content: JSONContent, paragraphName: string): JSONContent =>
    content.type === "paragraph"
        ? { ...content, type: "textBlock", attrs: { textBlock: paragraphName } }
        : { ...content, content: content.content?.map((child) => paragraphsToTextBlocks(child, paragraphName)) };

/**
 * The editor's extensions, plus what TipTap's `Markdown` extension needs to read and write Markdown with
 * them: text blocks are paragraphs and headings, and links hold a URL. Markdown can't express every
 * option, so a text block's tag must be unique and features such as underline or text alignment must
 * stay disabled.
 */
export function getTipTapRichTextMarkdownExtensions(options: TipTapRichTextEditorOptions & { textBlocks: TipTapTextBlock[] }): Extensions {
    const { textBlocks } = options;
    const paragraph = textBlocks.find((textBlock) => textBlock.tag === "p");
    if (!paragraph) {
        throw new Error("Markdown needs a text block with the tag p");
    }
    const textBlockForHeadingLevel = (level: number) => textBlocks.find((textBlock) => headingLevelOf(textBlock) === level) ?? paragraph;

    const extensions = getTipTapRichTextExtensions(options).map((extension) => {
        if (extension instanceof Node && extension.name === "textBlock") {
            return extension.extend({
                markdownTokenName: "paragraph",
                parseMarkdown: (token, helpers) =>
                    helpers.createNode("textBlock", { textBlock: paragraph.name }, helpers.parseInline(token.tokens ?? [])),
                renderMarkdown: (node, helpers) => {
                    const textBlock = textBlocks.find((candidate) => candidate.name === node.attrs?.textBlock) ?? paragraph;
                    const level = headingLevelOf(textBlock);
                    const content = helpers.renderChildren(node.content ?? []);
                    return level === undefined ? content : `${"#".repeat(level)} ${content}`;
                },
            });
        }

        if (extension instanceof Node && extension.name === "listItem") {
            return extension.extend({
                markdownTokenName: ListItem.config.markdownTokenName,
                parseMarkdown(token, helpers) {
                    const result = ListItem.config.parseMarkdown?.call({ ...this, options: ListItem.options, parent: undefined }, token, helpers);
                    return Array.isArray(result)
                        ? result.map((content) => paragraphsToTextBlocks(content, paragraph.name))
                        : result && !("mark" in result)
                          ? paragraphsToTextBlocks(result, paragraph.name)
                          : (result ?? []);
                },
                renderMarkdown: ListItem.config.renderMarkdown,
            });
        }

        if (extension instanceof Mark && extension.name === "link") {
            return extension.extend({
                markdownTokenName: "link",
                parseMarkdown: (token, helpers) =>
                    helpers.applyMark("link", helpers.parseInline(token.tokens ?? []), { data: { url: token.href } satisfies UrlLinkData }),
                renderMarkdown: (node, helpers) => `[${helpers.renderChildren(node)}](${(node.attrs?.data as UrlLinkData | null)?.url ?? ""})`,
            });
        }

        return extension;
    });

    return [
        ...extensions,
        Extension.create({
            name: "textBlockHeadingMarkdown",
            markdownTokenName: "heading",
            parseMarkdown: (token, helpers): TipTapRichTextContent =>
                helpers.createNode(
                    "textBlock",
                    { textBlock: textBlockForHeadingLevel(token.depth ?? 1).name },
                    helpers.parseInline(token.tokens ?? []),
                ),
        }),
        Markdown,
    ];
}
