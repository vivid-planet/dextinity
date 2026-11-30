import {
    BlockCategory,
    type BlockContext,
    type BlockInterface,
    createBlocksBlock,
    createCompositeBlock,
    createCompositeBlockSelectField,
    createListBlock,
} from "@dextinity/cms-admin";
import { describe, expect, it } from "vitest";

import type { BlockEditRoot } from "./blockTree";
import { type BlockEditOperation, planBlockEdits } from "./planBlockEdits";

// Converts like a block that declares the fields "text" and "alignment": fields it does not declare are dropped on the
// way in.
const createTextBlock = (name: string) =>
    ({
        name,
        displayName: name,
        category: BlockCategory.TextAndContent,
        defaultValues: () => ({ text: "", alignment: "left" }),
        input2State: (input: unknown) => input,
        output2State: async (output: Record<string, unknown>) => ({ text: output.text, alignment: output.alignment }),
        state2Output: (state: unknown) => state,
        isValid: async () => true,
    }) as unknown as BlockInterface;

const textBlock = createTextBlock("Text");
const newsBlock = createTextBlock("News");
const groupBlock = createListBlock({ name: "Group", block: textBlock });
const contentBlock = createBlocksBlock<{ userGroup: string }>({
    name: "Content",
    supportedBlocks: { text: textBlock, news: newsBlock, group: groupBlock },
    additionalItemFields: { userGroup: { defaultValue: "all" } },
});
const stageBlock = createListBlock({ name: "Stage", block: textBlock, maxVisibleBlocks: 1 });
const seoBlock = createCompositeBlock({
    name: "Seo",
    displayName: "SEO",
    blocks: {
        title: { block: textBlock },
        priority: { block: createCompositeBlockSelectField<string>({ defaultValue: "normal", options: [{ value: "normal", label: "Normal" }] }) },
    },
});

const roots: BlockEditRoot[] = [
    { name: "content", block: contentBlock, schemaBlockName: "PageContent" },
    { name: "stage", block: stageBlock, schemaBlockName: "Stage" },
    { name: "seo", block: seoBlock, schemaBlockName: "Seo" },
];

type Item = { key: string; type?: string; visible: boolean; selected: boolean; slideIn: boolean; props: unknown; userGroup?: string };

const item = ({
    key,
    type,
    props = { text: key, alignment: "left" },
    visible = true,
}: {
    key: string;
    type?: string;
    props?: unknown;
    visible?: boolean;
}) => ({
    key,
    ...(type ? { type, userGroup: "all" } : {}),
    visible,
    selected: false,
    slideIn: false,
    props,
});

const createStates = ({ content = [item({ key: "a", type: "text" }), item({ key: "b", type: "text" })], stage = [item({ key: "s1" })] } = {}) => ({
    content: { blocks: content },
    stage: { blocks: stage },
    seo: { title: { text: "Title", alignment: "left" }, priority: "normal" },
});

const plan = (
    operations: BlockEditOperation[],
    { states = createStates(), isBlockInsertable }: { states?: Record<string, unknown>; isBlockInsertable?: (block: BlockInterface) => boolean } = {},
) => planBlockEdits({ roots, states, operations, isBlockInsertable, blockContext: {} as BlockContext });

const itemsOf = (state: unknown) => (state as { blocks: Item[] }).blocks;
const keysOf = (state: unknown) => itemsOf(state).map(({ key }) => key);

describe("planBlockEdits", () => {
    it("inserts a block at the given position, with a new key, the converted props, and the default values", async () => {
        const { states, results } = await plan([{ operation: "insert", parent: "content", type: "text", props: { text: "New" }, index: 1 }]);
        const inserted = itemsOf(states?.content)[1];

        expect(results).toEqual([{ operation: "insert", key: inserted.key, parent: "content", type: "text", index: 1, visible: true }]);
        expect(inserted).toMatchObject({ type: "text", visible: true, userGroup: "all", props: { text: "New", alignment: "left" } });
        expect(keysOf(states?.content)).toEqual(["a", inserted.key, "b"]);
        expect(Object.keys(states ?? {})).toEqual(["content"]);
    });

    it("applies the operations in order, each one seeing what the preceding ones left", async () => {
        const { states, results } = await plan(
            [
                { operation: "remove", key: "a" },
                { operation: "move", key: "c", index: 0 },
            ],
            {
                states: createStates({
                    content: [item({ key: "a", type: "text" }), item({ key: "b", type: "text" }), item({ key: "c", type: "text" })],
                }),
            },
        );

        expect(results).toEqual([
            { operation: "remove", key: "a", type: "text", index: 0 },
            { operation: "move", key: "c", type: "text", from: 1, index: 0 },
        ]);
        expect(keysOf(states?.content)).toEqual(["c", "b"]);
    });

    it("applies none of the operations when one fails, and names the one that did", async () => {
        await expect(
            plan([
                { operation: "remove", key: "a" },
                { operation: "update", key: "missing", props: { text: "Changed" } },
            ]),
        ).rejects.toThrow(
            'Operation 2 ("update") failed, so none of the 2 operations were applied and the content is unchanged. No block with the key "missing" exists.',
        );
    });

    it("inserts only the blocks the content scope offers, but still updates a block of another type", async () => {
        const states = createStates({ content: [item({ key: "a", type: "news" })] });
        const isBlockInsertable = (block: BlockInterface) => block !== newsBlock;

        await expect(plan([{ operation: "insert", parent: "content", type: "news", props: {} }], { states, isBlockInsertable })).rejects.toThrow(
            'Unknown block type "news". Insertable types: group, text.',
        );
        await expect(plan([{ operation: "update", key: "a", props: { text: "Changed" } }], { states, isBlockInsertable })).resolves.toMatchObject({
            results: [{ operation: "update", key: "a", type: "news" }],
        });
    });

    it("refuses a field the block does not have instead of dropping it silently", async () => {
        await expect(plan([{ operation: "update", key: "a", props: { headline: "Changed" } }])).rejects.toThrow(
            'The "text" block has no field "headline"',
        );
    });

    it("keeps the key, visibility, user group, and untouched fields of an updated block", async () => {
        const states = createStates({ content: [item({ key: "a", type: "text", props: { text: "Old", alignment: "right" }, visible: false })] });

        const { states: planned } = await plan([{ operation: "update", key: "a", props: { text: "New" } }], { states });

        expect(itemsOf(planned?.content)).toEqual([item({ key: "a", type: "text", props: { text: "New", alignment: "right" }, visible: false })]);
    });

    it("changes nothing for a move to the position the block holds, or a show of a visible block", async () => {
        const { states, results } = await plan([
            { operation: "move", key: "a", index: 0 },
            { operation: "show", key: "b" },
        ]);

        expect(states).toBeNull();
        expect(results).toContainEqual({ operation: "show", key: "b", type: "text", index: 1, wasVisible: true });
    });

    it("edits the blocks nested inside a block", async () => {
        const states = createStates({
            content: [item({ key: "group", type: "group", props: { blocks: [item({ key: "n1" }), item({ key: "n2" })] } })],
        });

        const { states: planned, results } = await plan(
            [
                { operation: "update", key: "n1", props: { text: "Changed" } },
                { operation: "remove", key: "n2" },
                { operation: "insert", parent: "group", props: { text: "New" }, index: 0 },
            ],
            { states },
        );
        const nested = itemsOf(itemsOf(planned?.content)[0].props);

        expect(nested.map(({ props }) => props)).toEqual([
            { text: "New", alignment: "left" },
            { text: "Changed", alignment: "left" },
        ]);
        expect(results[2]).toMatchObject({ operation: "insert", parent: "group", index: 0, visible: true });
        expect(results[2]).not.toHaveProperty("type");
    });

    it("inserts into a list of one block without a type, hidden when the list shows no more blocks", async () => {
        const { states, results } = await plan([{ operation: "insert", parent: "stage", props: { text: "Second" } }]);

        expect(itemsOf(states?.stage)[1]).toMatchObject({ visible: false, props: { text: "Second" } });
        expect(results[0]).toMatchObject({ visible: false, warnings: [expect.stringContaining('"stage" shows at most 1 block')] });
    });

    it("updates a root that holds no list, and a block that is a field of another block", async () => {
        const { states } = await plan([
            { operation: "update", key: "seo", props: { priority: "high" } },
            { operation: "update", key: "seo/title", props: { text: "New title" } },
        ]);

        expect(states?.seo).toEqual({ title: { text: "New title", alignment: "left" }, priority: "high" });
    });

    it("says why a block can't be inserted into, removed, or moved", async () => {
        await expect(plan([{ operation: "insert", parent: "seo", props: {} }])).rejects.toThrow('The block "seo" holds no list of blocks');
        await expect(plan([{ operation: "remove", key: "seo/title" }])).rejects.toThrow('The block "seo/title" isn\'t an item of a list of blocks');
        await expect(plan([{ operation: "hide", key: "content" }])).rejects.toThrow('"content" is a root block, which can\'t be hidden.');
        await expect(plan([{ operation: "insert", parent: "content", props: {} }])).rejects.toThrow(
            '"content" holds blocks of several types, so the insertion needs a "type"',
        );
        await expect(plan([{ operation: "update", key: "seo/description", props: {} }])).rejects.toThrow(
            'The block "seo" holds no block "description". It holds: "title".',
        );
    });

    it("says that a block can't be addressed when the block holding it doesn't expose its blocks", async () => {
        const opaqueBlock = { ...createTextBlock("Opaque") } as BlockInterface;
        const opaqueRoots: BlockEditRoot[] = [{ name: "content", block: opaqueBlock, schemaBlockName: "Opaque" }];

        await expect(
            planBlockEdits({
                roots: opaqueRoots,
                states: { content: { items: [item({ key: "hidden" })] } },
                operations: [{ operation: "remove", key: "hidden" }],
                blockContext: {} as BlockContext,
            }),
        ).rejects.toThrow('The block "hidden" is inside a block that doesn\'t expose the blocks it holds');
    });
});
