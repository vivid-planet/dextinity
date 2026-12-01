import type { JSONContent } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { convertDraftJsToTipTapRichTextContent, type DraftJsRawContent } from "./convertDraftJsToTipTapRichTextContent";
import type { TipTapRichTextEditorOptions } from "./options";

const block = (text: string, type = "unstyled", rest: Partial<DraftJsRawContent["blocks"][number]> = {}): DraftJsRawContent["blocks"][number] => ({
    text,
    type,
    depth: 0,
    inlineStyleRanges: [],
    entityRanges: [],
    ...rest,
});

const text = (value: string, marks?: JSONContent["marks"]): JSONContent =>
    marks ? { type: "text", text: value, marks } : { type: "text", text: value };
const textBlock = (name: string, ...content: JSONContent[]): JSONContent =>
    content.length > 0 ? { type: "textBlock", attrs: { textBlock: name }, content } : { type: "textBlock", attrs: { textBlock: name } };
const paragraph = (...content: JSONContent[]) => textBlock("paragraph", ...content);
const listItem = (...content: JSONContent[]): JSONContent => ({ type: "listItem", content });

const linkOptions: TipTapRichTextEditorOptions = {
    link: { createInitialData: () => ({ url: "" }), Form: () => null },
};

describe("convertDraftJsToTipTapRichTextContent", () => {
    it("should convert paragraphs and headings to the text blocks with their tags", () => {
        const content = convertDraftJsToTipTapRichTextContent({
            blocks: [block("Text"), block("One", "header-one"), block("Six", "header-six"), block("")],
        });

        expect(content).toEqual({
            type: "doc",
            content: [paragraph(text("Text")), textBlock("heading-1", text("One")), textBlock("heading-6", text("Six")), paragraph()],
        });
    });

    it("should fall back to the default text block for a heading level without a text block", () => {
        const content = convertDraftJsToTipTapRichTextContent(
            { blocks: [block("Title", "header-three"), block("Quote", "blockquote")] },
            {
                textBlocks: [
                    { name: "copy", label: "Copy", tag: "p" },
                    { name: "title", label: "Title", tag: "h2" },
                ],
            },
        );

        expect(content).toEqual({ type: "doc", content: [textBlock("copy", text("Title")), textBlock("copy", text("Quote"))] });
    });

    it("should convert inline styles the options enable, counting offsets in code points like Draft.js", () => {
        const content = convertDraftJsToTipTapRichTextContent({
            blocks: [
                block("😀 bold italic u", "unstyled", {
                    inlineStyleRanges: [
                        { offset: 2, length: 11, style: "BOLD" },
                        { offset: 7, length: 6, style: "ITALIC" },
                        { offset: 14, length: 1, style: "UNDERLINE" },
                    ],
                }),
                block("s sub sup", "unstyled", {
                    inlineStyleRanges: [
                        { offset: 0, length: 1, style: "STRIKETHROUGH" },
                        { offset: 2, length: 3, style: "SUB" },
                        { offset: 6, length: 3, style: "SUP" },
                    ],
                }),
            ],
        });

        // Underline is disabled by default, so its text stays without the mark.
        expect(content).toEqual({
            type: "doc",
            content: [
                paragraph(text("😀 "), text("bold ", [{ type: "bold" }]), text("italic", [{ type: "bold" }, { type: "italic" }]), text(" u")),
                paragraph(
                    text("s", [{ type: "strike" }]),
                    text(" "),
                    text("sub", [{ type: "subscript" }]),
                    text(" "),
                    text("sup", [{ type: "superscript" }]),
                ),
            ],
        });
    });

    it("should convert link entities to links holding the entity's data, if links are enabled", () => {
        const draftJsContent: DraftJsRawContent = {
            blocks: [block("a link", "unstyled", { entityRanges: [{ offset: 2, length: 4, key: 0 }] })],
            entityMap: { 0: { type: "LINK", data: { url: "https://example.com" } } },
        };

        expect(convertDraftJsToTipTapRichTextContent(draftJsContent, linkOptions)).toEqual({
            type: "doc",
            content: [paragraph(text("a "), text("link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }]))],
        });
        expect(convertDraftJsToTipTapRichTextContent(draftJsContent)).toEqual({ type: "doc", content: [paragraph(text("a link"))] });
    });

    it("should turn soft line breaks into hard breaks", () => {
        expect(convertDraftJsToTipTapRichTextContent({ blocks: [block("one\ntwo")] })).toEqual({
            type: "doc",
            content: [paragraph(text("one"), { type: "hardBreak" }, text("two"))],
        });
    });

    it("should nest list items by their depth and start a new list when the type changes", () => {
        const content = convertDraftJsToTipTapRichTextContent({
            blocks: [
                block("A", "unordered-list-item"),
                block("A.1", "unordered-list-item", { depth: 1 }),
                block("A.1.1", "ordered-list-item", { depth: 3 }),
                block("B", "unordered-list-item"),
                block("1", "ordered-list-item"),
                block("After"),
            ],
        });

        expect(content).toEqual({
            type: "doc",
            content: [
                {
                    type: "bulletList",
                    content: [
                        listItem(paragraph(text("A")), {
                            type: "bulletList",
                            content: [listItem(paragraph(text("A.1")), { type: "orderedList", content: [listItem(paragraph(text("A.1.1")))] })],
                        }),
                        listItem(paragraph(text("B"))),
                    ],
                },
                { type: "orderedList", content: [listItem(paragraph(text("1")))] },
                paragraph(text("After")),
            ],
        });
    });

    it("should place list items deeper than listLevelMax on the deepest allowed level", () => {
        const content = convertDraftJsToTipTapRichTextContent(
            { blocks: [block("A", "unordered-list-item"), block("A.1", "unordered-list-item", { depth: 1 })] },
            { listLevelMax: 1 },
        );

        expect(content).toEqual({
            type: "doc",
            content: [{ type: "bulletList", content: [listItem(paragraph(text("A"))), listItem(paragraph(text("A.1")))] }],
        });
    });

    it("should turn list items into paragraphs if their list is disabled", () => {
        expect(convertDraftJsToTipTapRichTextContent({ blocks: [block("Item", "ordered-list-item")] }, { orderedList: false })).toEqual({
            type: "doc",
            content: [paragraph(text("Item"))],
        });
    });

    it("should return an empty document for content without blocks", () => {
        expect(convertDraftJsToTipTapRichTextContent({ blocks: [] })).toEqual({ type: "doc", content: [paragraph()] });
    });
});
