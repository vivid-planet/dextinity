import { describe, expect, it } from "vitest";

import type { BlockContext } from "../blocks/context/BlockContext";
import { type BlockEditOperation, planBlockEdits } from "./planBlockEdits";
import { createTestBlocks, stageItem, teaserItem, textItem } from "./testBlocks";

const blockContext = {} as BlockContext;

type ContentState = { blocks: Array<ReturnType<typeof textItem> | ReturnType<typeof teaserItem>> };
type StageState = { blocks: Array<ReturnType<typeof stageItem>> };

function plan({
    content = { blocks: [textItem("a"), textItem("b")] },
    stage = { blocks: [stageItem("s1")] },
    operations,
    isBlockInsertable,
}: {
    content?: ContentState;
    stage?: StageState;
    operations: BlockEditOperation[];
    isBlockInsertable?: Parameters<typeof planBlockEdits>[0]["isBlockInsertable"];
}) {
    const { roots } = createTestBlocks();
    return planBlockEdits({ roots, states: { content, stage }, operations, isBlockInsertable, blockContext });
}

const keysOf = (state: unknown) => (state as { blocks: Array<{ key: string }> }).blocks.map((block) => block.key);

describe("planBlockEdits", () => {
    it("inserts a block at the given position, with a new key, the converted props, and the default values", async () => {
        const { changedStates, results } = await plan({
            operations: [{ operation: "insert", route: "content", type: "text", props: { text: "New" }, index: 1 }],
        });
        const blocks = (changedStates.content as ContentState).blocks;

        expect(results).toEqual([{ operation: "insert", route: `content/${blocks[1].key}`, type: "text", index: 1 }]);
        expect(blocks[1]).toMatchObject({ type: "text", visible: true, props: { text: "New", alignment: "left" }, userGroup: "all" });
        expect(keysOf(changedStates.content)).toEqual(["a", blocks[1].key, "b"]);
        expect(changedStates).not.toHaveProperty("stage");
    });

    it("applies the operations in order, each one seeing what the preceding ones left", async () => {
        const { changedStates, results } = await plan({
            content: { blocks: [textItem("a"), textItem("b"), textItem("c")] },
            operations: [
                { operation: "remove", route: "content/a" },
                { operation: "move", route: "content/c", index: 0 },
            ],
        });

        expect(results).toEqual([
            { operation: "remove", route: "content/a", type: "text", index: 0 },
            { operation: "move", route: "content/c", type: "text", from: 1, index: 0 },
        ]);
        expect(keysOf(changedStates.content)).toEqual(["c", "b"]);
    });

    it("applies none of the operations when one fails, and names the one that did", async () => {
        await expect(
            plan({
                operations: [
                    { operation: "remove", route: "content/a" },
                    { operation: "update", route: "content/missing", props: { text: "Changed" } },
                ],
            }),
        ).rejects.toThrow(
            'Operation 2 ("update") failed, so none of the 2 operations were applied and the content is unchanged. "content" holds no block "missing".',
        );
    });

    it("inserts only the blocks that may be inserted, but still updates a block of another type", async () => {
        const isBlockInsertable = (block: { name: string }) => block.name !== "Quote";
        const content = { blocks: [textItem("a", { type: "quote" })] };

        await expect(
            plan({ content, isBlockInsertable, operations: [{ operation: "insert", route: "content", type: "quote", props: {} }] }),
        ).rejects.toThrow('Unknown block type "quote". The types that can be inserted into "content": teaser, text.');
        await expect(
            plan({ content, isBlockInsertable, operations: [{ operation: "update", route: "content/a", props: { text: "Changed" } }] }),
        ).resolves.toMatchObject({
            results: [{ operation: "update", route: "content/a" }],
        });
    });

    it("refuses a field the block does not have instead of dropping it silently", async () => {
        await expect(plan({ operations: [{ operation: "update", route: "content/a", props: { headline: "Changed" } }] })).rejects.toThrow(
            'The block at "content/a" has no field "headline"',
        );
    });

    it("keeps the key, visibility, item fields, and untouched fields of an updated block", async () => {
        const block = { ...textItem("a", { visible: false }), props: { text: "Old", alignment: "right" }, userGroup: "admin" };

        const { changedStates } = await plan({
            content: { blocks: [block] },
            operations: [{ operation: "update", route: "content/a", props: { text: "New" } }],
        });

        expect((changedStates.content as ContentState).blocks).toEqual([{ ...block, props: { text: "New", alignment: "right" } }]);
    });

    it("changes nothing for a move to the position the block holds, or a show of a visible block", async () => {
        const { changedStates, results } = await plan({
            operations: [
                { operation: "move", route: "content/a", index: 0 },
                { operation: "show", route: "content/b" },
            ],
        });

        expect(changedStates).toEqual({});
        expect(results).toContainEqual({ operation: "show", route: "content/b", type: "text", index: 1, wasVisible: true });
    });

    describe("nested blocks", () => {
        const text = textItem("a");
        const teaser = teaserItem("t");
        const content = { blocks: [text, teaser] };

        it("updates a block nested in another one, leaving every other block's state as it is", async () => {
            const { changedStates } = await plan({
                content,
                operations: [{ operation: "update", route: "content/t/items/item2", props: { text: "Changed" } }],
            });
            const [changedText, changedTeaser] = (changedStates.content as ContentState).blocks as [
                ReturnType<typeof textItem>,
                ReturnType<typeof teaserItem>,
            ];

            expect(changedTeaser.props.items.blocks[1].props).toEqual({ text: "Changed", alignment: "left" });
            expect(changedTeaser.props.items.blocks[0]).toBe(teaser.props.items.blocks[0]);
            expect(changedTeaser.props.title).toBe(teaser.props.title);
            expect(changedText).toBe(text);
        });

        it("updates a field block, a one-of block's variant, and an optional block's block", async () => {
            const { changedStates } = await plan({
                content,
                operations: [
                    { operation: "update", route: "content/t/title", props: { text: "New title" } },
                    { operation: "update", route: "content/t/media/quote", props: { text: "New quote" } },
                    { operation: "update", route: "content/t/caption", props: { visible: true } },
                    // The block of an optional block that was never turned on starts from its default values.
                    { operation: "update", route: "content/t/caption/block", props: { text: "Caption" } },
                ],
            });
            const { props } = (changedStates.content as ContentState).blocks[1] as ReturnType<typeof teaserItem>;

            expect(props.title).toEqual({ text: "New title", alignment: "left" });
            expect(props.media.attachedBlocks[0].props).toEqual({ text: "New quote", alignment: "left" });
            expect(props.caption).toEqual({ visible: true, block: { text: "Caption", alignment: "left" } });
        });

        it("inserts into, moves in, and removes from a list nested in a block, whose blocks are all of one type", async () => {
            const { changedStates, results } = await plan({
                content,
                operations: [
                    { operation: "insert", route: "content/t/items", props: { text: "Item 3" } },
                    { operation: "move", route: "content/t/items/item2", index: 0 },
                    { operation: "remove", route: "content/t/items/item1" },
                ],
            });
            const { props } = (changedStates.content as ContentState).blocks[1] as ReturnType<typeof teaserItem>;

            expect(results[0]).toMatchObject({ operation: "insert", type: "Text", index: 2 });
            expect(props.items.blocks.map(({ props }) => props.text)).toEqual(["Item 2", "Item 3"]);
        });

        it("says where a route stops resolving, and which blocks are there", async () => {
            await expect(plan({ content, operations: [{ operation: "update", route: "content/t/subtitle", props: {} }] })).rejects.toThrow(
                '"content/t" holds no block "subtitle". The blocks it holds: "title", "items", "media", "caption".',
            );
            await expect(plan({ content, operations: [{ operation: "update", route: "seo", props: {} }] })).rejects.toThrow(
                'The route "seo" does not start at a block that can be edited. A route starts with one of: content, stage.',
            );
        });

        it("refuses to insert into, or to remove, move, show, or hide, a block that isn't part of a list", async () => {
            await expect(plan({ content, operations: [{ operation: "insert", route: "content/t/title", props: {} }] })).rejects.toThrow(
                'The block at "content/t/title" is no list of blocks, so no block can be inserted into it.',
            );
            await expect(plan({ content, operations: [{ operation: "remove", route: "content/t/title" }] })).rejects.toThrow(
                'The block at "content/t/title" is no item of a list, so it cannot be removed',
            );
        });

        it("keeps the minimum of visible blocks of a list", async () => {
            const teaser = teaserItem("t");
            teaser.props.items.blocks[1].visible = false;

            await expect(
                plan({ content: { blocks: [teaser] }, operations: [{ operation: "hide", route: "content/t/items/item1" }] }),
            ).rejects.toThrow(
                '"content/t/items" shows at least 1 visible block, so "content/t/items/item1" cannot be hidden until another one is shown.',
            );
        });
    });

    it("inserts a block whose state holds a React element that can reach itself, like the layout preview of a columns block", async () => {
        const styledType: Record<string, unknown> = {};
        styledType.__emotion_real = styledType;
        const { roots } = createTestBlocks({ withPreviewElement: { $$typeof: Symbol.for("react.element"), type: styledType, props: {} } });

        await expect(
            planBlockEdits({
                roots,
                states: { content: { blocks: [] } },
                operations: [{ operation: "insert", route: "content", type: "text", props: {} }],
                blockContext,
            }),
        ).resolves.toMatchObject({ results: [{ operation: "insert", type: "text" }] });
    });

    describe("a list that shows a single visible block, like the stage", () => {
        it("inserts a block hidden while another one is visible, and says so", async () => {
            const { changedStates, results } = await plan({ operations: [{ operation: "insert", route: "stage", props: { text: "New" } }] });

            expect((changedStates.stage as StageState).blocks[1]).toMatchObject({ visible: false, props: { text: "New", alignment: "left" } });
            expect(results[0]).toMatchObject({ type: "Text", warnings: [expect.stringContaining("The block was inserted hidden")] });
        });

        it("refuses to show a block while another one is visible", async () => {
            await expect(
                plan({ stage: { blocks: [stageItem("s1"), stageItem("s2", false)] }, operations: [{ operation: "show", route: "stage/s2" }] }),
            ).rejects.toThrow('"stage" shows at most 1 visible block, so "stage/s2" can only be shown once "stage/s1" is hidden.');
        });

        it("switches the visible block when the visible one is hidden first", async () => {
            const { changedStates } = await plan({
                stage: { blocks: [stageItem("s1"), stageItem("s2", false)] },
                operations: [
                    { operation: "hide", route: "stage/s1" },
                    { operation: "show", route: "stage/s2" },
                ],
            });

            expect((changedStates.stage as StageState).blocks.map(({ visible }) => visible)).toEqual([false, true]);
        });
    });
});
