import { describe, expect, it } from "vitest";

import { createSeoBlock } from "../blocks/createSeoBlock";
import { createCompositeBlock } from "../blocks/factories/createCompositeBlock";
import { createCompositeBlockSwitchField } from "../blocks/helpers/createCompositeBlockSwitchField";
import { createCompositeBlockTextField } from "../blocks/helpers/createCompositeBlockTextField";
import type { BlockInterface } from "../blocks/types";
import { summarizeBlockStateForAiMode } from "./blockStateSummary";
import { createTestBlocks, stageItem, teaserItem, textItem } from "./testBlocks";

const contentBlock = { extractTextContents: () => ["Hello"] } as unknown as BlockInterface;

const linkState = (activeType: string, attachedBlocks: { type: string; props: unknown }[]) => ({ attachedBlocks, activeType, block: {} });

describe("summarizeBlockStateForAiMode", () => {
    it("outlines the blocks by key and type, marking hidden ones, with the text contents of the block", () => {
        const state = {
            blocks: [
                { key: "a", type: "text", visible: true, props: {} },
                {
                    key: "b",
                    type: "contentGroup",
                    visible: false,
                    props: { content: { blocks: [{ key: "c", type: "divider", visible: true, props: {} }] } },
                },
            ],
        };

        expect(summarizeBlockStateForAiMode(contentBlock, state)).toEqual({
            blocks: [
                { key: "a", type: "text" },
                { key: "b", type: "contentGroup", hidden: true, blocks: [{ key: "c", type: "divider" }] },
            ],
            textContents: ["Hello"],
        });
    });

    it("attaches the files and links a block references to that block, once each", () => {
        const state = {
            blocks: [
                {
                    key: "a",
                    type: "image",
                    visible: true,
                    props: { damFile: { id: "file-1", name: "header.jpg" }, alternative: { damFile: { id: "file-1", name: "header.jpg" } } },
                },
                {
                    key: "b",
                    type: "button",
                    visible: true,
                    props: { link: linkState("external", [{ type: "external", props: { targetUrl: "https://example.com" } }]) },
                },
                {
                    key: "c",
                    type: "button",
                    visible: true,
                    props: { link: linkState("email", [{ type: "email", props: { email: "info@example.com" } }]) },
                },
                { key: "d", type: "button", visible: true, props: { link: linkState("phone", [{ type: "phone", props: { phone: "+43 1 234" } }]) } },
            ],
        };

        expect(summarizeBlockStateForAiMode(contentBlock, state).blocks).toEqual([
            { key: "a", type: "image", files: [{ id: "file-1", name: "header.jpg" }] },
            { key: "b", type: "button", links: [{ url: "https://example.com" }] },
            { key: "c", type: "button", links: [{ email: "info@example.com" }] },
            { key: "d", type: "button", links: [{ phone: "+43 1 234" }] },
        ]);
    });

    it("leaves out the link of a variant that is not the active one", () => {
        const state = {
            blocks: [
                {
                    key: "a",
                    type: "button",
                    visible: true,
                    props: {
                        link: linkState("email", [
                            { type: "external", props: { targetUrl: "https://example.com" } },
                            { type: "email", props: { email: "info@example.com" } },
                        ]),
                    },
                },
            ],
        };

        expect(summarizeBlockStateForAiMode(contentBlock, state).blocks).toEqual([
            { key: "a", type: "button", links: [{ email: "info@example.com" }] },
        ]);
    });

    it("attaches the pages an internal link points to and the videos a block embeds", () => {
        const state = {
            blocks: [
                {
                    key: "a",
                    type: "teaser",
                    visible: true,
                    props: {
                        link: linkState("internal", [
                            { type: "internal", props: { targetPage: { id: "node-1", name: "About us", path: "/about-us" } } },
                        ]),
                    },
                },
                { key: "b", type: "media", visible: true, props: { youtubeIdentifier: "dQw4w9WgXcQ" } },
            ],
        };

        expect(summarizeBlockStateForAiMode(contentBlock, state).blocks).toEqual([
            { key: "a", type: "teaser", links: [{ pageTreeNodeId: "node-1", name: "About us", path: "/about-us" }] },
            { key: "b", type: "media", videos: [{ platform: "youtube", identifier: "dQw4w9WgXcQ" }] },
        ]);
    });
});

describe("summarizeBlockStateForAiMode with a route", () => {
    it("adds the route of every block in a list, also nested ones, and the type of a list's single block", () => {
        const { ContentBlock, StageBlock } = createTestBlocks();

        const content = summarizeBlockStateForAiMode(ContentBlock, { blocks: [textItem("a"), teaserItem("t")] }, { route: "content" });
        const stage = summarizeBlockStateForAiMode(StageBlock, { blocks: [stageItem("s1")] }, { route: "stage" });

        expect(content.blocks).toMatchObject([
            { key: "a", route: "content/a", type: "text" },
            {
                key: "t",
                route: "content/t",
                type: "teaser",
                blocks: [
                    { key: "item1", route: "content/t/items/item1", type: "Text" },
                    { key: "item2", route: "content/t/items/item2", type: "Text" },
                ],
            },
        ]);
        expect(stage.blocks).toMatchObject([{ key: "s1", route: "stage/s1", type: "Text" }]);
    });
});

it("gives the blocks inside a pasted block the routes below it, although they keep the keys of the copied block's", () => {
    const { ContentBlock } = createTestBlocks();
    const original = teaserItem("t1");
    const pasted = { ...teaserItem("t2"), props: structuredClone(original.props) };
    pasted.props.items.blocks[0].props.text = "Pasted item";

    const { blocks } = summarizeBlockStateForAiMode(ContentBlock, { blocks: [original, pasted] }, { route: "content" });

    expect(blocks.map((outline) => outline.blocks?.map(({ route }) => route))).toEqual([
        ["content/t1/items/item1", "content/t1/items/item2"],
        ["content/t2/items/item1", "content/t2/items/item2"],
    ]);
    expect(blocks.map((outline) => outline.blocks?.[0].fields?.text)).toEqual(["Item 1", "Pasted item"]);
});

describe("summarizeBlockStateForAiMode with fields", () => {
    it("reports the fields of a composite block by name, also those of its block fields, and the texts that aren't a field", () => {
        const { TextBlock } = createTestBlocks();
        const richTextBlock = {
            ...TextBlock,
            name: "RichText",
            extractTextContents: (state: { draftContent: { text: string } }) => [state.draftContent.text],
        } as unknown as BlockInterface;
        const HeadingBlock = createCompositeBlock({
            name: "Heading",
            displayName: "Heading",
            blocks: {
                eyebrow: { block: createCompositeBlockTextField({ label: "Eyebrow", extractTextContents: (state) => [state] }) },
                headline: { block: TextBlock },
                description: { block: richTextBlock },
                anchor: { block: createCompositeBlockSwitchField({ label: "Anchor" }) },
            },
        });

        expect(
            summarizeBlockStateForAiMode(HeadingBlock, {
                eyebrow: "News",
                headline: { text: "Welcome", alignment: "left" },
                description: { draftContent: { text: "A rich text" } },
                anchor: true,
            }),
        ).toEqual({
            fields: { eyebrow: "News", anchor: true },
            childBlocks: { headline: { fields: { text: "Welcome", alignment: "left" } } },
            textContents: ["A rich text"],
            blocks: [],
        });
    });

    it("reports the blocks in a block field with their routes apart from the block's own fields, so that a field isn't taken for a block", () => {
        const { TextBlock } = createTestBlocks();
        const FooterBlock = createCompositeBlock({
            name: "Footer",
            displayName: "Footer",
            blocks: {
                caption: { block: TextBlock },
                copyrightNotice: { block: createCompositeBlockTextField({ label: "Copyright notice" }) },
            },
        });

        expect(
            summarizeBlockStateForAiMode(
                FooterBlock,
                { caption: { text: "", alignment: "left" }, copyrightNotice: "© Company" },
                { route: "content" },
            ),
        ).toEqual({
            fields: { copyrightNotice: "© Company" },
            childBlocks: { caption: { route: "content/caption", fields: { alignment: "left" } } },
            blocks: [],
        });
    });

    it("keeps a rich text that has the same text as a field of another block", () => {
        const { TextBlock } = createTestBlocks();
        const richTextBlock = {
            ...TextBlock,
            name: "RichText",
            extractTextContents: (state: { draftContent: { text: string } }) => [state.draftContent.text],
        } as unknown as BlockInterface;
        const TeaserItemBlock = createCompositeBlock({
            name: "TeaserItem",
            displayName: "Teaser item",
            blocks: {
                title: { block: createCompositeBlockTextField({ label: "Title" }) },
                description: { block: richTextBlock },
            },
        });

        expect(summarizeBlockStateForAiMode(TeaserItemBlock, { title: "Welcome", description: { draftContent: { text: "Welcome" } } })).toEqual({
            fields: { title: "Welcome" },
            textContents: ["Welcome"],
            blocks: [],
        });
    });

    it("reports the fields of every block in a list next to its outline, and those of the active variant of a one-of block", () => {
        const { ContentBlock } = createTestBlocks();

        const summary = summarizeBlockStateForAiMode(ContentBlock, { blocks: [textItem("a", { text: "Hello" }), teaserItem("t")] });

        expect(summary).not.toHaveProperty("fields");
        expect(summary).not.toHaveProperty("textContents");
        expect(summary.blocks).toEqual([
            { key: "a", type: "text", fields: { text: "Hello", alignment: "left" } },
            {
                key: "t",
                type: "teaser",
                childBlocks: {
                    title: { fields: { text: "Title", alignment: "left" } },
                    media: { fields: { activeType: "quote" }, childBlocks: { quote: { fields: { text: "Quote", alignment: "left" } } } },
                    caption: { fields: { visible: false } },
                },
                blocks: [
                    { key: "item1", fields: { text: "Item 1", alignment: "left" } },
                    { key: "item2", fields: { text: "Item 2", alignment: "left" } },
                ],
            },
        ]);
    });

    it("reports the settings of the SEO block that are set, and leaves out its image's metadata", () => {
        const SeoBlock = createSeoBlock();

        const summary = summarizeBlockStateForAiMode(SeoBlock, {
            ...SeoBlock.defaultValues(),
            htmlTitle: "About us",
            metaDescription: "",
            canonicalUrl: "https://example.com/about-us",
            alternativeLinks: [{ code: "de", url: "https://example.com/de/ueber-uns" }],
            openGraphImage: { visible: true, block: { damFile: { id: "file-1", name: "og.jpg", image: { width: 1200 } }, cropArea: {} } },
        });

        expect(summary).toEqual({
            fields: {
                htmlTitle: "About us",
                canonicalUrl: "https://example.com/about-us",
                noIndex: false,
                priority: "0_5",
                changeFrequency: "weekly",
                alternativeLinks: [{ code: "de", url: "https://example.com/de/ueber-uns" }],
            },
            childBlocks: { openGraphImage: { fields: { visible: true } } },
            blocks: [],
            files: [{ id: "file-1", name: "og.jpg" }],
        });
    });
});
