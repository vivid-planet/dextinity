import { getSchema } from "@tiptap/core";
import { validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { BlockMetaFieldKind } from "../block.js";
import { getBlocksMeta } from "../blocks-meta.js";
import { ExternalLinkBlock } from "../externalLink/external-link.block.js";
import { createLinkBlock } from "../factories/createLinkBlock.js";
import {
    buildExtensions,
    createTipTapRichTextBlock,
    type CreateTipTapRichTextBlockOptions,
    resolveTipTapOptions,
    type TipTapRichTextBlockContent,
    type TipTapRichTextBlockDataInterface,
    type TipTapRichTextBlockInputInterface,
    type TipTapTextBlock,
} from "./createTipTapRichTextBlock.js";

const paragraphOnly: TipTapTextBlock[] = [{ name: "paragraph", tag: "p" }];

const headingLevels234: TipTapTextBlock[] = [
    { name: "paragraph", tag: "p" },
    { name: "heading-2", tag: "h2" },
    { name: "heading-3", tag: "h3" },
    { name: "heading-4", tag: "h4" },
];

const headingOnly234: TipTapTextBlock[] = [
    { name: "heading-2", tag: "h2" },
    { name: "heading-3", tag: "h3" },
    { name: "heading-4", tag: "h4" },
];

// Disables all features that aren't explicitly enabled, to pin down the schema a test expects.
const onlyFeatures = (options: CreateTipTapRichTextBlockOptions = {}): CreateTipTapRichTextBlockOptions => ({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    sub: false,
    sup: false,
    textBlocks: paragraphOnly,
    orderedList: false,
    unorderedList: false,
    nonBreakingSpace: false,
    softHyphen: false,
    ...options,
});

describe("createTipTapRichTextBlock schema", () => {
    it.each([
        ["default text blocks", {}],
        ["heading-only text blocks", { textBlocks: headingOnly234 }],
    ])("should use the text block as the default block type with %s, like the Admin's schema", (_name, options) => {
        const schema = getSchema(
            buildExtensions({
                resolvedOptions: resolveTipTapOptions(options),
                inlineStyles: [],
                placeholders: [],
                hasBlockChildBlocks: true,
                hasInlineChildBlocks: false,
            }),
        );

        expect(schema.topNodeType.contentMatch.defaultType?.name).toBe("textBlock");
    });
});

describe("createTipTapRichTextBlock validation", () => {
    describe("default schema (default features)", () => {
        const block = createTipTapRichTextBlock({}, "TestDefault");

        it("should accept a valid empty document", async () => {
            const input = block.blockInputFactory({
                tipTapContent: { type: "doc", content: [{ type: "textBlock" }] },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a paragraph with text", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Hello world" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept bold text", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "bold" }], text: "Bold text" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept italic and strike marks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "italic" }, { type: "strike" }], text: "Styled" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject underline marks (disabled by default)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "underline" }], text: "Underlined" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should accept headings", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Title" }] },
                        { type: "textBlock", attrs: { textBlock: "heading-3" }, content: [{ type: "text", text: "Subtitle" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept ordered and bullet lists", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "orderedList",
                            content: [{ type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "One" }] }] }],
                        },
                        {
                            type: "bulletList",
                            content: [{ type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "Bullet" }] }] }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a text block inside a list item that takes a heading as the default", async () => {
            // The first text block is the default, so a node naming none is a heading here.
            const headingDefaultBlock = createTipTapRichTextBlock(
                {
                    textBlocks: [
                        { name: "heading-1", tag: "h1" },
                        { name: "paragraph", tag: "p" },
                    ],
                },
                "TestHeadingDefaultListItem",
            );
            const input = headingDefaultBlock.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [{ type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "Heading" }] }] }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject a heading text block inside a list item", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [{ type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Heading" }] }],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but a text block has a "textBlock", "textBlockStyle", or "textAlign" that the rich text doesn\'t allow, or a list item holds a text block that isn\'t a paragraph. The text blocks are: "paragraph", "heading-1", "heading-2", "heading-3", "heading-4", "heading-5", "heading-6"; the alignments: none',
            );
        });

        it("should reject a heading text block nested deeper inside a list item", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        { type: "textBlock", content: [{ type: "text", text: "One" }] },
                                        {
                                            type: "bulletList",
                                            content: [
                                                {
                                                    type: "listItem",
                                                    content: [
                                                        {
                                                            type: "textBlock",
                                                            attrs: { textBlock: "heading-2" },
                                                            content: [{ type: "text", text: "Nested heading" }],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should accept superscript and subscript marks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                { type: "text", marks: [{ type: "superscript" }], text: "sup" },
                                { type: "text", marks: [{ type: "subscript" }], text: "sub" },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept nonBreakingSpace and softHyphen nodes", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                { type: "text", text: "before" },
                                { type: "nonBreakingSpace" },
                                { type: "text", text: "after" },
                                { type: "softHyphen" },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject an unknown node type", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "unknownBlock", content: [{ type: "text", text: "test" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but it doesn\'t fit the rich text\'s schema: Unknown node type: unknownBlock. An empty rich text is {"type":"doc","content":[{"type":"textBlock","attrs":{"textBlock":"paragraph"}}]}.',
            );
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should reject an unknown mark type", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "highlight" }], text: "test" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                "tipTapContent must be valid TipTap JSON content, but it uses a mark that the rich text doesn't support. Its marks are: bold, italic, strike, superscript, subscript",
            );
        });

        it("should reject a blockquote (disabled in config)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "blockquote",
                            content: [{ type: "textBlock", content: [{ type: "text", text: "quoted" }] }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject a codeBlock (disabled in config)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "codeBlock", content: [{ type: "text", text: "code" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject a horizontalRule (disabled in config)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Above" }] }, { type: "horizontalRule" }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should accept a hardBreak", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", content: [{ type: "text", text: "First" }, { type: "hardBreak" }, { type: "text", text: "Second" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject null content", async () => {
            // Cast required because the typed input rejects invalid content at compile time; here we test the runtime guard.
            const input = block.blockInputFactory({ tipTapContent: null as unknown as TipTapRichTextBlockContent });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe("tipTapContent must be valid TipTap JSON content, but it is null, not an object");
        });

        it("should reject a string instead of object", async () => {
            // Cast required because the typed input rejects invalid content at compile time; here we test the runtime guard.
            const input = block.blockInputFactory({ tipTapContent: "not an object" as unknown as TipTapRichTextBlockContent });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe("tipTapContent must be valid TipTap JSON content, but it is a string, not an object");
        });

        it("should reject an empty object", async () => {
            const input = block.blockInputFactory({ tipTapContent: {} });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject a document without content", async () => {
            const errors = await validate(block.blockInputFactory({ tipTapContent: { type: "doc", content: [] } }));
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but it is a document without content. A document holds at least one text block, also when it is empty. An empty rich text is {"type":"doc","content":[{"type":"textBlock","attrs":{"textBlock":"paragraph"}}]}.',
            );
        });

        it("should reject a text node with an empty text", async () => {
            const errors = await validate(
                block.blockInputFactory({ tipTapContent: { type: "doc", content: [{ type: "textBlock", content: [{ type: "text", text: "" }] }] } }),
            );
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but it holds a text node with an empty "text". Leave the node out instead: a text block without text has no "content". An empty rich text is {"type":"doc","content":[{"type":"textBlock","attrs":{"textBlock":"paragraph"}}]}.',
            );
        });
    });

    describe("bold-only schema", () => {
        const block = createTipTapRichTextBlock(onlyFeatures({ bold: true }), "TestBoldOnly");

        it("should accept bold text", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "bold" }], text: "Bold" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject italic (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "italic" }], text: "Italic" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject underline (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "underline" }], text: "Underlined" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject headings (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Title" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject ordered lists (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "orderedList",
                            content: [{ type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "One" }] }] }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject nonBreakingSpace (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "nonBreakingSpace" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });
    });

    describe("schema with underline support", () => {
        const block = createTipTapRichTextBlock(onlyFeatures({ underline: true }), "TestUnderline");

        it("should accept underline marks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "underline" }], text: "Underlined" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });
    });

    describe("textAlign", () => {
        const contentAligned = (textAlign: unknown) => ({
            type: "doc",
            content: [{ type: "textBlock", attrs: { textAlign }, content: [{ type: "text", text: "Aligned" }] }],
        });

        it("should reject a textAlign attribute when textAlign is disabled", async () => {
            const block = createTipTapRichTextBlock(onlyFeatures(), "TestTextAlignDisabled");
            const errors = await validate(block.blockInputFactory({ tipTapContent: contentAligned("center") }));
            expect(errors).toHaveLength(1);
        });

        describe("enabled", () => {
            const block = createTipTapRichTextBlock(onlyFeatures({ textAlign: true }), "TestTextAlign");

            it.each(["left", "center", "right", "justify", null])("should accept textAlign %s", async (textAlign) => {
                const errors = await validate(block.blockInputFactory({ tipTapContent: contentAligned(textAlign) }));
                expect(errors).toHaveLength(0);
            });

            it.each(["start", "middle", 1])("should reject textAlign %s", async (textAlign) => {
                const errors = await validate(block.blockInputFactory({ tipTapContent: contentAligned(textAlign) }));
                expect(errors).toHaveLength(1);
            });
        });

        describe("enabled for some alignments", () => {
            const block = createTipTapRichTextBlock(onlyFeatures({ textAlign: { left: true, center: true, right: false } }), "TestTextAlignSome");

            it.each(["left", "center", null])("should accept textAlign %s", async (textAlign) => {
                const errors = await validate(block.blockInputFactory({ tipTapContent: contentAligned(textAlign) }));
                expect(errors).toHaveLength(0);
            });

            it.each(["right", "justify"])("should reject textAlign %s", async (textAlign) => {
                const errors = await validate(block.blockInputFactory({ tipTapContent: contentAligned(textAlign) }));
                expect(errors).toHaveLength(1);
            });
        });
    });

    describe("schema with text block styles", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({
                bold: true,
                textBlocks: [
                    { name: "paragraph", tag: "p", styles: [{ name: "intro" }, { name: "highlight" }] },
                    { name: "heading-1", tag: "h1", styles: [{ name: "highlight" }] },
                    { name: "heading-2", tag: "h2", styles: [{ name: "highlight" }] },
                ],
            }),
            "TestBlockStyles",
        );

        it("should accept a paragraph with textBlockStyle attribute", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlockStyle: "intro" },
                            content: [{ type: "text", text: "Intro text" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a heading with textBlockStyle attribute", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "heading-1", textBlockStyle: "highlight" },
                            content: [{ type: "text", text: "Highlighted heading" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a paragraph with null textBlockStyle", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlockStyle: null },
                            content: [{ type: "text", text: "Default" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });
    });

    describe("schema with text block styles and lists", () => {
        const block = createTipTapRichTextBlock(
            {
                bold: true,
                orderedList: { styles: [{ name: "listStyle" }] },
                unorderedList: { styles: [{ name: "listStyle" }] },
                textBlocks: [
                    { name: "paragraph", tag: "p", styles: [{ name: "intro" }, { name: "highlight" }] },
                    { name: "heading-1", tag: "h1", styles: [{ name: "highlight" }] },
                ],
            },
            "TestBlockStylesList",
        );

        it("should accept a paragraph with textBlockStyle inside an ordered list", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "orderedList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        {
                                            type: "textBlock",
                                            attrs: { textBlockStyle: "listStyle" },
                                            content: [{ type: "text", text: "Styled list item" }],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a paragraph with textBlockStyle inside a bullet list", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        {
                                            type: "textBlock",
                                            attrs: { textBlockStyle: "highlight" },
                                            content: [{ type: "text", text: "Highlighted bullet" }],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a list item paragraph with null textBlockStyle", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        {
                                            type: "textBlock",
                                            attrs: { textBlockStyle: null },
                                            content: [{ type: "text", text: "Default bullet" }],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });
    });

    describe("inlineStyles", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({
                bold: true,
                inlineStyles: [{ name: "highlight" }, { name: "tag" }],
            }),
            "TestInlineStyles",
        );

        it("should accept text with inlineStyle mark", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "highlight" } }], text: "Highlighted" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept text with inlineStyle and bold marks combined", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "bold" }, { type: "inlineStyle", attrs: { type: "tag" } }], text: "Bold Tag" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept text without inlineStyle mark", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Plain text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });
    });

    describe("inlineStyles rejected when not configured", () => {
        const block = createTipTapRichTextBlock(onlyFeatures({ bold: true }), "TestNoInlineStyles");

        it("should reject inlineStyle mark when inlineStyles not configured", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "highlight" } }], text: "Highlighted" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });
    });

    describe("inlineStyles with appliesTo", () => {
        const block = createTipTapRichTextBlock(
            {
                bold: true,
                inlineStyles: [
                    { name: "highlight" },
                    { name: "tag", appliesTo: ["paragraph"] },
                    { name: "heading-accent", appliesTo: ["heading-1", "heading-2"] },
                ],
            },
            "TestInlineStylesAppliesTo",
        );

        it("should accept inline style without appliesTo in any block type", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "heading-1" },
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "highlight" } }], text: "Highlight heading" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept inline style in a matching block type", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "tag" } }], text: "Tagged" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject inline style in a non-matching block type", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "heading-1" },
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "tag" } }], text: "Tag in heading" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but it uses an inline style that isn\'t one of "highlight", "tag", "heading-accent", or one in a text block that isn\'t in the style\'s appliesTo',
            );
        });

        it("should accept heading-accent in heading-1", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "heading-1" },
                            content: [{ type: "text", marks: [{ type: "inlineStyle", attrs: { type: "heading-accent" } }], text: "Accent heading" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject heading-accent in heading-3", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "heading-3" },
                            content: [
                                { type: "text", marks: [{ type: "inlineStyle", attrs: { type: "heading-accent" } }], text: "Accent heading 3" },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject heading-accent in a paragraph", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            attrs: { textBlock: "paragraph" },
                            content: [
                                { type: "text", marks: [{ type: "inlineStyle", attrs: { type: "heading-accent" } }], text: "Accent in paragraph" },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });
    });

    describe("minimal schema (no features)", () => {
        const block = createTipTapRichTextBlock(onlyFeatures(), "TestMinimal");

        it("should accept a plain paragraph", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Plain text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject bold (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "bold" }], text: "Bold" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject strike (disabled)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "text", marks: [{ type: "strike" }], text: "Struck" }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });
    });

    describe("schema with link block", () => {
        const LinkBlock = createLinkBlock({ supportedBlocks: { external: ExternalLinkBlock } }, "TestLink");
        const block = createTipTapRichTextBlock({ link: LinkBlock }, "TestWithLink");

        it("should accept text with a valid link mark", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                {
                                    type: "text",
                                    marks: [
                                        {
                                            type: "link",
                                            attrs: {
                                                data: {
                                                    attachedBlocks: [
                                                        {
                                                            type: "external",
                                                            props: { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false },
                                                        },
                                                    ],
                                                    activeType: "external",
                                                    title: null,
                                                },
                                            },
                                        },
                                    ],
                                    text: "click here",
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept content without any link marks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "No links" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should return childBlocksInfo for link marks", () => {
            const blockData = block.blockDataFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                {
                                    type: "text",
                                    marks: [
                                        {
                                            type: "link",
                                            attrs: {
                                                data: {
                                                    attachedBlocks: [
                                                        {
                                                            type: "external",
                                                            props: { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false },
                                                        },
                                                    ],
                                                    activeType: "external",
                                                    title: null,
                                                },
                                            },
                                        },
                                    ],
                                    text: "first link",
                                },
                                { type: "text", text: " and " },
                                {
                                    type: "text",
                                    marks: [
                                        {
                                            type: "link",
                                            attrs: {
                                                data: {
                                                    attachedBlocks: [
                                                        {
                                                            type: "external",
                                                            props: { targetUrl: "https://other.com", openInNewWindow: true, noFollow: false },
                                                        },
                                                    ],
                                                    activeType: "external",
                                                    title: null,
                                                },
                                            },
                                        },
                                    ],
                                    text: "second link",
                                },
                            ],
                        },
                    ],
                },
            });

            const childBlocks = blockData.childBlocksInfo();
            expect(childBlocks).toHaveLength(2);

            expect(childBlocks[0].visible).toBe(true);
            expect(childBlocks[0].name).toBe("TestLink");
            expect(childBlocks[0].relJsonPath).toEqual(["tipTapContent", "content", "0", "content", "0", "marks", "0", "attrs", "data"]);

            expect(childBlocks[1].visible).toBe(true);
            expect(childBlocks[1].name).toBe("TestLink");
            expect(childBlocks[1].relJsonPath).toEqual(["tipTapContent", "content", "0", "content", "2", "marks", "0", "attrs", "data"]);
        });

        it("should return empty childBlocksInfo when no link marks", () => {
            const blockData = block.blockDataFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "No links" }] }],
                },
            });

            expect(blockData.childBlocksInfo()).toHaveLength(0);
        });

        it("should reject link mark with invalid link data", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                {
                                    type: "text",
                                    marks: [
                                        {
                                            type: "link",
                                            attrs: {
                                                data: {
                                                    title: null,
                                                    attachedBlocks: [{ type: "invalid", props: {} }],
                                                    activeType: "invalid",
                                                },
                                            },
                                        },
                                    ],
                                    text: "bad link",
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but the "data" of a link mark is no valid input of the link block: attachedBlocks.0.type: type must be one of the following values: external; activeType must be one of the following values: external',
            );
        });

        it("should reject link mark with an invalid field in its attached block", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                {
                                    type: "text",
                                    marks: [
                                        {
                                            type: "link",
                                            attrs: {
                                                data: {
                                                    title: null,
                                                    attachedBlocks: [
                                                        {
                                                            type: "external",
                                                            props: { targetUrl: "javascript:alert(1)", openInNewWindow: false, noFollow: false },
                                                        },
                                                    ],
                                                    activeType: "external",
                                                },
                                            },
                                        },
                                    ],
                                    text: "bad link",
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but the "data" of a link mark is no valid input of the link block: attachedBlocks.0.props.targetUrl: Invalid link target',
            );
        });
    });

    describe("maxTextBlocks option", () => {
        const block = createTipTapRichTextBlock({ maxTextBlocks: 2 }, "TestMaxBlocks");

        it("should accept content within maxTextBlocks limit", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", content: [{ type: "text", text: "First" }] },
                        { type: "textBlock", content: [{ type: "text", text: "Second" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept content with fewer blocks than maxTextBlocks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Only one" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject content exceeding maxTextBlocks limit", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", content: [{ type: "text", text: "First" }] },
                        { type: "textBlock", content: [{ type: "text", text: "Second" }] },
                        { type: "textBlock", content: [{ type: "text", text: "Third" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                "tipTapContent must be valid TipTap JSON content, but it holds 3 top-level nodes, while at most 2 are allowed",
            );
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should reject content with many blocks exceeding limit", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", content: [{ type: "text", text: "1" }] },
                        { type: "textBlock", content: [{ type: "text", text: "2" }] },
                        { type: "textBlock", content: [{ type: "text", text: "3" }] },
                        { type: "textBlock", content: [{ type: "text", text: "4" }] },
                        { type: "textBlock", content: [{ type: "text", text: "5" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });
    });

    describe("schema with placeholders", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({
                bold: true,
                placeholders: [{ name: "firstName" }, { name: "lastName" }],
            }),
            "TestPlaceholders",
        );

        it("should accept a placeholder with a valid name", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [
                                { type: "text", text: "Hello " },
                                { type: "placeholder", attrs: { name: "firstName" } },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a placeholder with a non-existing name", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "placeholder", attrs: { name: "unknownField" } }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but it uses the placeholder "unknownField", which isn\'t one of: firstName, lastName',
            );
            expect(errors[0].property).toBe("tipTapContent");
        });
    });

    describe("schema without placeholders", () => {
        const block = createTipTapRichTextBlock(onlyFeatures({ bold: true }), "TestNoPlaceholders");

        it("should reject a placeholder node when no placeholders are configured", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "textBlock",
                            content: [{ type: "placeholder", attrs: { name: "firstName" } }],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].property).toBe("tipTapContent");
        });
    });

    describe("listLevelMax option", () => {
        const block = createTipTapRichTextBlock({ listLevelMax: 2 }, "TestListLevelMax");

        it("should accept a flat list (depth 1)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                { type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "Item 1" }] }] },
                                { type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "Item 2" }] }] },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept a nested list within limit (depth 2)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        { type: "textBlock", content: [{ type: "text", text: "Item 1" }] },
                                        {
                                            type: "bulletList",
                                            content: [
                                                {
                                                    type: "listItem",
                                                    content: [{ type: "textBlock", content: [{ type: "text", text: "Nested" }] }],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a nested list exceeding limit (depth 3)", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        { type: "textBlock", content: [{ type: "text", text: "Item 1" }] },
                                        {
                                            type: "bulletList",
                                            content: [
                                                {
                                                    type: "listItem",
                                                    content: [
                                                        { type: "textBlock", content: [{ type: "text", text: "Nested" }] },
                                                        {
                                                            type: "bulletList",
                                                            content: [
                                                                {
                                                                    type: "listItem",
                                                                    content: [
                                                                        {
                                                                            type: "textBlock",
                                                                            content: [{ type: "text", text: "Too deep" }],
                                                                        },
                                                                    ],
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                "tipTapContent must be valid TipTap JSON content, but it nests lists 3 levels deep, while at most 2 are allowed",
            );
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should reject ordered list exceeding limit", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "orderedList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        { type: "textBlock", content: [{ type: "text", text: "Item 1" }] },
                                        {
                                            type: "orderedList",
                                            content: [
                                                {
                                                    type: "listItem",
                                                    content: [
                                                        { type: "textBlock", content: [{ type: "text", text: "Nested" }] },
                                                        {
                                                            type: "orderedList",
                                                            content: [
                                                                {
                                                                    type: "listItem",
                                                                    content: [
                                                                        {
                                                                            type: "textBlock",
                                                                            content: [{ type: "text", text: "Too deep" }],
                                                                        },
                                                                    ],
                                                                },
                                                            ],
                                                        },
                                                    ],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should accept content without lists regardless of listLevelMax", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", content: [{ type: "text", text: "Just text" }] },
                        { type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Heading" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should work with listLevelMax of 1 (flat lists only)", async () => {
            const flatOnlyBlock = createTipTapRichTextBlock({ listLevelMax: 1 }, "TestListLevelMaxFlat");

            const validInput = flatOnlyBlock.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [{ type: "listItem", content: [{ type: "textBlock", content: [{ type: "text", text: "Item" }] }] }],
                        },
                    ],
                },
            });
            const validErrors = await validate(validInput);
            expect(validErrors).toHaveLength(0);

            const invalidInput = flatOnlyBlock.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        {
                            type: "bulletList",
                            content: [
                                {
                                    type: "listItem",
                                    content: [
                                        { type: "textBlock", content: [{ type: "text", text: "Item" }] },
                                        {
                                            type: "bulletList",
                                            content: [
                                                {
                                                    type: "listItem",
                                                    content: [{ type: "textBlock", content: [{ type: "text", text: "Nested" }] }],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            });
            const invalidErrors = await validate(invalidInput);
            expect(invalidErrors).toHaveLength(1);
        });
    });

    describe("textBlocks option", () => {
        const block = createTipTapRichTextBlock({ textBlocks: headingLevels234 }, "TestHeadingLevels");

        it("should accept a heading within the allowed levels", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "heading-2" }, content: [{ type: "text", text: "Heading" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a heading level no text block is configured for", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Heading" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should accept a text block without a name, which takes the default text block", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should accept two text blocks sharing a tag, told apart by the textBlock attribute", async () => {
            const sharedTagBlock = createTipTapRichTextBlock(
                {
                    textBlocks: [
                        { name: "paragraph", tag: "p" },
                        { name: "display", tag: "h1" },
                        { name: "heading-1", tag: "h1" },
                    ],
                },
                "TestSharedTag",
            );
            const input = sharedTagBlock.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [
                        { type: "textBlock", attrs: { textBlock: "display" }, content: [{ type: "text", text: "Display" }] },
                        { type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Heading" }] },
                    ],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should throw for an unsupported text block tag", () => {
            expect(() => createTipTapRichTextBlock({ textBlocks: [{ name: "paragraph", tag: "div" as "p" }] }, "TestInvalidTag")).toThrow();
        });

        it("should throw for an empty textBlocks array", () => {
            expect(() => createTipTapRichTextBlock({ textBlocks: [] }, "TestEmptyTextBlocks")).toThrow();
        });

        it("should throw when a text block or a list offers the same style twice, because a style's name identifies it", () => {
            expect(() =>
                createTipTapRichTextBlock(
                    { textBlocks: [{ name: "paragraph", tag: "p", styles: [{ name: "copy100" }, { name: "copy100" }] }] },
                    "TestDuplicateStyle",
                ),
            ).toThrow();
            expect(() =>
                createTipTapRichTextBlock({ orderedList: { styles: [{ name: "list300" }, { name: "list300" }] } }, "TestDuplicateListStyle"),
            ).toThrow();
        });

        it("should throw when the defaultStyle is not one of the text block's styles", () => {
            expect(() =>
                createTipTapRichTextBlock(
                    { textBlocks: [{ name: "paragraph", tag: "p", styles: [{ name: "copy100" }], defaultStyle: "copy200" }] },
                    "TestInvalidDefaultStyle",
                ),
            ).toThrow();
        });

        it("should throw for a duplicate text block name", () => {
            expect(() =>
                createTipTapRichTextBlock(
                    {
                        textBlocks: [
                            { name: "heading", tag: "h1" },
                            { name: "heading", tag: "h2" },
                        ],
                    },
                    "TestDuplicateTextBlockName",
                ),
            ).toThrow();
        });

        it("should reject a text block that is no longer configured", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "removed" }, content: [{ type: "text", text: "Text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should throw when textBlockMap maps a DraftJS block type to an unconfigured text block", () => {
            expect(() =>
                createTipTapRichTextBlock(
                    {
                        textBlocks: [{ name: "paragraph", tag: "p" }],
                        migrateFromDraftJs: { textBlockMap: { "header-one": { textBlock: "heading-1" } } },
                    },
                    "TestUnknownTextBlockMapping",
                ),
            ).toThrow();
        });

        it("should accept content without headings regardless of the configured text blocks", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Just text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });
    });

    describe("heading-only schema (no paragraph text block)", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({ textBlocks: headingOnly234, defaultTextBlock: "heading-3", bold: true }),
            "TestHeadingOnly",
        );

        it("should accept a heading within the allowed levels", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "heading-3" }, content: [{ type: "text", text: "Headline" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a paragraph", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "paragraph" }, content: [{ type: "text", text: "Text" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should reject a heading level no text block is configured for", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "heading-1" }, content: [{ type: "text", text: "Headline" }] }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should throw when the defaultTextBlock is not one of the text blocks", () => {
            expect(() =>
                createTipTapRichTextBlock({ textBlocks: headingOnly234, defaultTextBlock: "heading-1" }, "TestInvalidDefaultTextBlock"),
            ).toThrow();
        });

        it("should throw when lists are enabled without a paragraph text block", () => {
            expect(() => createTipTapRichTextBlock({ textBlocks: headingOnly234, orderedList: true }, "TestHeadingOnlyWithOrderedList")).toThrow();
            expect(() =>
                createTipTapRichTextBlock({ textBlocks: headingOnly234, unorderedList: true }, "TestHeadingOnlyWithUnorderedList"),
            ).toThrow();
        });

        it("should disable lists by default when there is no paragraph text block", () => {
            const resolvedOptions = resolveTipTapOptions({ textBlocks: headingOnly234 });
            expect(resolvedOptions.orderedList).toBe(false);
            expect(resolvedOptions.unorderedList).toBe(false);
            expect(resolvedOptions.defaultTextBlock).toEqual({ name: "heading-2", tag: "h2", level: 2, styles: [], defaultStyle: null });
        });
    });

    describe("childBlocks option", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({ bold: true, childBlocks: { externalLink: { block: ExternalLinkBlock, display: "block" } } }),
            "TestChildBlocks",
        );

        const cmsBlockNode = (blockType: string, data: unknown) => ({
            type: "doc",
            content: [
                { type: "textBlock", content: [{ type: "text", text: "intro" }] },
                { type: "cmsBlock", attrs: { blockType, data } },
            ],
        });

        it("should accept a valid child block node", async () => {
            const input = block.blockInputFactory({
                tipTapContent: cmsBlockNode("externalLink", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject a child block node with an unknown blockType", async () => {
            const input = block.blockInputFactory({
                tipTapContent: cmsBlockNode("UnknownBlock", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but a block node has the "blockType" "UnknownBlock", which isn\'t one of: externalLink',
            );
            expect(errors[0].property).toBe("tipTapContent");
        });

        it("should reject a child block node with invalid data", async () => {
            const input = block.blockInputFactory({
                tipTapContent: cmsBlockNode("externalLink", { targetUrl: "not-a-url", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isTipTapContent).toBe(
                'tipTapContent must be valid TipTap JSON content, but the "data" of the block node of the type "externalLink" is no valid input of its block: Invalid link target',
            );
        });

        it("should reject a child block node when no childBlocks are configured", async () => {
            const blockWithoutChildBlocks = createTipTapRichTextBlock(onlyFeatures({ bold: true }), "TestNoChildBlocks");
            const input = blockWithoutChildBlocks.blockInputFactory({
                tipTapContent: cmsBlockNode("externalLink", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should return childBlocksInfo for child block nodes", () => {
            const blockData = block.blockDataFactory({
                tipTapContent: cmsBlockNode("externalLink", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });

            const childBlocks = blockData.childBlocksInfo();
            expect(childBlocks).toHaveLength(1);
            expect(childBlocks[0].visible).toBe(true);
            expect(childBlocks[0].name).toBe("ExternalLink");
            expect(childBlocks[0].relJsonPath).toEqual(["tipTapContent", "content", "1", "attrs", "data"]);
        });
    });

    describe("inline childBlocks option", () => {
        const block = createTipTapRichTextBlock(
            onlyFeatures({ bold: true, childBlocks: { externalLink: { block: ExternalLinkBlock, display: "inline" } } }),
            "TestInlineChildBlocks",
        );

        const inlineCmsBlockNode = (blockType: string, data: unknown) => ({
            type: "doc",
            content: [
                {
                    type: "textBlock",
                    content: [
                        { type: "text", text: "price " },
                        { type: "cmsInlineBlock", attrs: { blockType, data } },
                    ],
                },
            ],
        });

        it("should accept a valid inline child block node", async () => {
            const input = block.blockInputFactory({
                tipTapContent: inlineCmsBlockNode("externalLink", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(0);
        });

        it("should reject an inline child block node with invalid data", async () => {
            const input = block.blockInputFactory({
                tipTapContent: inlineCmsBlockNode("externalLink", { targetUrl: "not-a-url", openInNewWindow: false, noFollow: false }),
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should reject a block-level cmsBlock node when the child block is configured as inline", async () => {
            const input = block.blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "cmsBlock", attrs: { blockType: "ExternalLink", data: { targetUrl: "https://example.com" } } }],
                },
            });
            const errors = await validate(input);
            expect(errors).toHaveLength(1);
        });

        it("should return childBlocksInfo for inline child block nodes", () => {
            const blockData = block.blockDataFactory({
                tipTapContent: inlineCmsBlockNode("externalLink", { targetUrl: "https://example.com", openInNewWindow: false, noFollow: false }),
            });

            const childBlocks = blockData.childBlocksInfo();
            expect(childBlocks).toHaveLength(1);
            expect(childBlocks[0].name).toBe("ExternalLink");
            expect(childBlocks[0].relJsonPath).toEqual(["tipTapContent", "content", "0", "content", "1", "attrs", "data"]);
        });
    });
});

describe("createTipTapRichTextBlock block typing", () => {
    const block = createTipTapRichTextBlock(onlyFeatures({ bold: true }), "TestTyping");

    // The typed return value is what makes the block usable in fixtures: `blockInputFactory`
    // validates the `tipTapContent` shape at the call site (no type annotation needed) and the
    // resulting input/data expose `tipTapContent` as a typed property — rather than the untyped
    // `BlockInputInterface`/`BlockDataInterface` the factory returned before.
    it("should validate the input shape and expose typed tipTapContent on the input", () => {
        const input = block.blockInputFactory({
            tipTapContent: {
                type: "doc",
                content: [{ type: "textBlock", content: [{ type: "text", text: "Typed" }] }],
            },
        });

        expect(input.tipTapContent.type).toBe("doc");
    });

    it("should expose typed tipTapContent on the transformed block data", () => {
        const blockData = block
            .blockInputFactory({
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", content: [{ type: "text", text: "Typed data" }] }],
                },
            })
            .transformToBlockData();

        expect(blockData.tipTapContent.content?.[0].content?.[0].text).toBe("Typed data");
    });

    it("should expose typed tipTapContent via blockDataFactory", () => {
        const blockData = block.blockDataFactory({
            tipTapContent: {
                type: "doc",
                content: [{ type: "textBlock", content: [{ type: "text", text: "Factory data" }] }],
            },
        });

        expect(blockData.tipTapContent.content?.[0].content?.[0].text).toBe("Factory data");
    });

    it("should return values assignable to the exported interfaces", () => {
        const input: TipTapRichTextBlockInputInterface = block.blockInputFactory({
            tipTapContent: {
                type: "doc",
                content: [{ type: "textBlock", content: [{ type: "text", text: "Interfaces" }] }],
            },
        });
        const blockData: TipTapRichTextBlockDataInterface = input.transformToBlockData();

        expect(input.tipTapContent.type).toBe("doc");
        expect(blockData.tipTapContent.type).toBe("doc");
    });
});

describe("createTipTapRichTextBlock block meta", () => {
    const LinkBlock = createLinkBlock({ supportedBlocks: { external: ExternalLinkBlock } }, "TestMetaLink");
    const childBlocks = { externalLink: { block: ExternalLinkBlock, display: "block" as const } };

    it("should include the link block and the child blocks in the block meta", () => {
        const block = createTipTapRichTextBlock({ link: LinkBlock, childBlocks }, "TestMetaWithLink");

        const expectedFields = [
            {
                name: "tipTapContent",
                kind: BlockMetaFieldKind.TipTapRichTextBlock,
                childBlocks: { externalLink: ExternalLinkBlock },
                linkBlock: LinkBlock,
                tipTap: expect.any(Object),
                nullable: false,
            },
        ];

        expect(block.blockMeta.fields).toEqual(expectedFields);
        expect(block.blockInputMeta.fields).toEqual(expectedFields);
    });

    it("should include the link block name in the generated block meta", () => {
        const block = createTipTapRichTextBlock({ link: LinkBlock, childBlocks }, "TestMetaGenerated");

        const blockMeta = getBlocksMeta([block]).find(({ name }) => name === "TestMetaGenerated");

        expect(blockMeta?.fields).toEqual([
            {
                name: "tipTapContent",
                kind: "TipTapRichTextBlock",
                childBlocks: { externalLink: "ExternalLink" },
                linkBlock: "TestMetaLink",
                tipTap: expect.any(Object),
                nullable: false,
            },
        ]);
    });

    it("should omit the link when links are disabled", () => {
        const block = createTipTapRichTextBlock({}, "TestMetaWithoutLink");

        expect(block.blockMeta.fields).toEqual([
            {
                name: "tipTapContent",
                kind: BlockMetaFieldKind.TipTapRichTextBlock,
                childBlocks: {},
                linkBlock: undefined,
                tipTap: expect.any(Object),
                nullable: false,
            },
        ]);
    });
});

describe("createTipTapRichTextBlock defaultStyle on read", () => {
    const listStyles = { styles: [{ name: "list300" }, { name: "list200" }] };
    const block = createTipTapRichTextBlock(
        {
            textBlocks: [
                { name: "paragraph", tag: "p", styles: [{ name: "copy300" }, { name: "copy200" }], defaultStyle: "copy300" },
                { name: "heading-2", tag: "h2", styles: [{ name: "headline400" }], defaultStyle: "headline400" },
                { name: "heading-3", tag: "h3", styles: [{ name: "headline300" }] },
            ],
            orderedList: listStyles,
            unorderedList: { ...listStyles, defaultStyle: "list300" },
        },
        "TestDefaultStyleOnRead",
    );

    function textBlock(attrs: Record<string, unknown>): TipTapRichTextBlockContent {
        return { type: "textBlock", attrs, content: [{ type: "text", text: "Text" }] };
    }

    function read(content: TipTapRichTextBlockContent[]): TipTapRichTextBlockContent[] | undefined {
        return block.blockDataFactory({ tipTapContent: { type: "doc", content } }).tipTapContent.content;
    }

    it("fills in the text block's defaultStyle where the content carries no style", () => {
        expect(read([textBlock({ textBlock: "paragraph" }), textBlock({ textBlock: "heading-2", textBlockStyle: null })])).toEqual([
            textBlock({ textBlock: "paragraph", textBlockStyle: "copy300" }),
            textBlock({ textBlock: "heading-2", textBlockStyle: "headline400" }),
        ]);
    });

    it("keeps a style the content carries", () => {
        expect(read([textBlock({ textBlock: "paragraph", textBlockStyle: "copy200" })])).toEqual([
            textBlock({ textBlock: "paragraph", textBlockStyle: "copy200" }),
        ]);
    });

    it("leaves a text block without defaultStyle unstyled", () => {
        expect(read([textBlock({ textBlock: "heading-3" })])).toEqual([textBlock({ textBlock: "heading-3" })]);
    });

    it("gives a node naming no text block the default text block's defaultStyle", () => {
        expect(read([{ type: "textBlock", content: [{ type: "text", text: "Text" }] }])).toEqual([textBlock({ textBlockStyle: "copy300" })]);
    });

    it("takes the innermost list's defaultStyle inside a list item rather than the text block's", () => {
        expect(
            read([
                {
                    type: "orderedList",
                    content: [
                        {
                            type: "listItem",
                            content: [
                                textBlock({ textBlock: "paragraph" }),
                                { type: "bulletList", content: [{ type: "listItem", content: [textBlock({ textBlock: "paragraph" })] }] },
                            ],
                        },
                    ],
                },
            ]),
        ).toEqual([
            {
                type: "orderedList",
                content: [
                    {
                        type: "listItem",
                        content: [
                            // The ordered list has no defaultStyle, and inside it the text block's doesn't apply.
                            textBlock({ textBlock: "paragraph" }),
                            {
                                type: "bulletList",
                                content: [{ type: "listItem", content: [textBlock({ textBlock: "paragraph", textBlockStyle: "list300" })] }],
                            },
                        ],
                    },
                ],
            },
        ]);
    });

    it("leaves the content untouched where nothing has a defaultStyle", () => {
        const blockWithoutDefaults = createTipTapRichTextBlock(
            { textBlocks: [{ name: "paragraph", tag: "p", styles: [{ name: "copy300" }] }] },
            "TestNoDefaultStyleOnRead",
        );
        const content = [textBlock({ textBlock: "paragraph" })];

        expect(blockWithoutDefaults.blockDataFactory({ tipTapContent: { type: "doc", content } }).tipTapContent.content).toEqual(content);
    });
});

describe("createTipTapRichTextBlock searchText", () => {
    const block = createTipTapRichTextBlock({ textBlocks: headingLevels234 }, "TestSearchText");

    function searchText(content: TipTapRichTextBlockContent[]) {
        return block.blockDataFactory({ tipTapContent: { type: "doc", content } }).searchText();
    }

    function text(value: string, marks?: TipTapRichTextBlockContent["marks"]): TipTapRichTextBlockContent {
        return marks ? { type: "text", text: value, marks } : { type: "text", text: value };
    }

    function textBlock(name: string, content: TipTapRichTextBlockContent[]): TipTapRichTextBlockContent {
        return { type: "textBlock", attrs: { textBlock: name }, content };
    }

    it("returns one entry for a paragraph split into several text nodes by marks", () => {
        expect(
            searchText([
                textBlock("paragraph", [
                    text("Text with "),
                    text("bold", [{ type: "bold" }]),
                    text(", "),
                    text("italic", [{ type: "italic" }]),
                    text(" and a "),
                    text("link", [{ type: "link" }]),
                    text("."),
                ]),
            ]),
        ).toEqual(["Text with bold, italic and a link."]);
    });

    it("returns one weighted entry for a heading containing a mark", () => {
        expect(searchText([textBlock("heading-2", [text("A "), text("bold", [{ type: "bold" }]), text(" heading")])])).toEqual([
            { weight: "h2", text: "A bold heading" },
        ]);
    });

    it("returns one entry per text block", () => {
        expect(searchText([textBlock("paragraph", [text("First")]), textBlock("paragraph", [text("Second")])])).toEqual(["First", "Second"]);
    });

    it("returns one entry per list item", () => {
        expect(
            searchText([
                {
                    type: "bulletList",
                    content: [
                        { type: "listItem", content: [textBlock("paragraph", [text("First "), text("item", [{ type: "bold" }])])] },
                        { type: "listItem", content: [textBlock("paragraph", [text("Second item")])] },
                    ],
                },
            ]),
        ).toEqual(["First item", "Second item"]);
    });

    it("joins the text around a hard break with a newline", () => {
        expect(searchText([textBlock("paragraph", [text("First line"), { type: "hardBreak" }, text("Second line")])])).toEqual([
            "First line\nSecond line",
        ]);
    });

    it("joins the text around a non-breaking space with a space", () => {
        expect(searchText([textBlock("paragraph", [text("First"), { type: "nonBreakingSpace" }, text("Second")])])).toEqual(["First Second"]);
    });

    it("returns no entry for an empty text block", () => {
        expect(searchText([textBlock("paragraph", []), textBlock("paragraph", [text("Text")])])).toEqual(["Text"]);
    });

    it("returns no entries when indexSearchText is disabled", () => {
        const blockWithoutSearchText = createTipTapRichTextBlock({ indexSearchText: false }, "TestSearchTextDisabled");

        expect(
            blockWithoutSearchText
                .blockDataFactory({ tipTapContent: { type: "doc", content: [textBlock("paragraph", [text("Text")])] } })
                .searchText(),
        ).toEqual([]);
    });
});
