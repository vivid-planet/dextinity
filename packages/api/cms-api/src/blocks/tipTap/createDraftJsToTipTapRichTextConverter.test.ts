import { IsUrl } from "class-validator";
import { describe, expect, it } from "vitest";

import { createDraftJsToTipTapRichTextConverter } from "./createDraftJsToTipTapRichTextConverter.js";

class UrlLinkData {
    @IsUrl()
    url: string;
}

const draftBlock = (text: string, overrides: object = {}) => ({
    key: "k",
    type: "unstyled",
    text,
    depth: 0,
    inlineStyleRanges: [],
    entityRanges: [],
    data: {},
    ...overrides,
});

const linkContent = (url: string) => ({
    blocks: [draftBlock("Link", { entityRanges: [{ key: 0, offset: 0, length: 4 }] })],
    entityMap: { 0: { type: "LINK", mutability: "MUTABLE", data: { url } } },
});

const paragraph = (text: string, marks?: object[]) => ({
    type: "textBlock",
    attrs: { textBlock: "paragraph" },
    content: [{ type: "text", text, ...(marks ? { marks } : {}) }],
});

describe("createDraftJsToTipTapRichTextConverter", () => {
    it("should convert content stored as a JSON string", async () => {
        const convert = createDraftJsToTipTapRichTextConverter();
        const draftContent = {
            blocks: [draftBlock("Hello", { inlineStyleRanges: [{ style: "BOLD", offset: 0, length: 5 }] })],
            entityMap: {},
        };

        const expected = { type: "doc", content: [paragraph("Hello", [{ type: "bold" }])] };
        expect(await convert(JSON.stringify(draftContent))).toEqual(expected);
        expect(await convert(draftContent)).toEqual(expected);
    });

    it("should keep the data of links", async () => {
        const convert = createDraftJsToTipTapRichTextConverter({ link: UrlLinkData });
        expect(await convert(linkContent("https://example.com"))).toEqual({
            type: "doc",
            content: [paragraph("Link", [{ type: "link", attrs: { data: { url: "https://example.com" } } }])],
        });
    });

    it("should keep only the text of formatting the options don't enable", async () => {
        const convert = createDraftJsToTipTapRichTextConverter();
        expect(await convert(linkContent("https://example.com"))).toEqual({ type: "doc", content: [paragraph("Link")] });
    });

    it("should keep non-breaking spaces and soft hyphens in the text by default", async () => {
        const convert = createDraftJsToTipTapRichTextConverter();
        expect(await convert({ blocks: [draftBlock("a\u00a0b\u00adc")], entityMap: {} })).toEqual({
            type: "doc",
            content: [paragraph("a\u00a0b\u00adc")],
        });
    });

    it("should apply the mappings of custom styles", async () => {
        const convert = createDraftJsToTipTapRichTextConverter({
            textBlocks: [{ name: "paragraph", tag: "p", styles: [{ name: "small" }] }],
            inlineStyles: [{ name: "highlight" }],
            textBlockMap: { "paragraph-small": { textBlock: "paragraph", textBlockStyle: "small" } },
            inlineStyleMap: { HIGHLIGHT: "highlight" },
        });
        const { content } = await convert({
            blocks: [draftBlock("Hello", { type: "paragraph-small", inlineStyleRanges: [{ style: "HIGHLIGHT", offset: 0, length: 5 }] })],
            entityMap: {},
        });
        expect(content).toEqual([
            {
                type: "textBlock",
                attrs: { textBlock: "paragraph", textBlockStyle: "small" },
                content: [{ type: "text", text: "Hello", marks: [{ type: "inlineStyle", attrs: { type: "highlight" } }] }],
            },
        ]);
    });

    it("should reject content that isn't valid for the options", async () => {
        const convert = createDraftJsToTipTapRichTextConverter({ link: UrlLinkData, maxTextBlocks: 1 });
        await expect(convert(linkContent("not a url"))).rejects.toThrow("url must be a URL address");
        await expect(convert({ blocks: [draftBlock("1"), draftBlock("2")], entityMap: {} })).rejects.toThrow("at most 1 are allowed");
    });

    it.each([null, "null", "{}", { type: "doc", content: [] }])("should reject %j, which is no Draft.js content", async (content) => {
        await expect(createDraftJsToTipTapRichTextConverter()(content)).rejects.toThrow("no raw Draft.js content");
    });

    it("should reject a mapping to a text block or inline style that isn't configured", () => {
        expect(() => createDraftJsToTipTapRichTextConverter({ textBlockMap: { small: { textBlock: "unknown" } } })).toThrow("not configured");
        expect(() => createDraftJsToTipTapRichTextConverter({ inlineStyleMap: { HIGHLIGHT: "unknown" } })).toThrow("not configured");
    });
});
