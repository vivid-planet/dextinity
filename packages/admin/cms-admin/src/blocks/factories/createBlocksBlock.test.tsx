import { describe, expect, it } from "vitest";

import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory } from "../types";
import { createBlocksBlock } from "./createBlocksBlock";

describe("createBlocksBlock", () => {
    const TestBlock = {
        ...createBlockSkeleton(),
        category: BlockCategory.TextAndContent,
        name: "title",
        displayName: "Title",
        defaultValues: () => ({}),
    };

    const TestBlock2 = TestBlock;

    it("should override block's values", () => {
        const nameOverride = "override name";
        const block = createBlocksBlock(
            {
                name: "testBlocksBlock",
                displayName: "Test List Block",
                supportedBlocks: { TestBlock, TestBlock2 },
            },
            (block) => {
                block.name = nameOverride;
                return block;
            },
        );
        expect(block.name).toBe(nameOverride);
    });

    describe("child blocks", () => {
        const blocksBlock = createBlocksBlock({
            name: "testBlocksBlock",
            supportedBlocks: { TestBlock, TestBlock2 },
            maxVisibleBlocks: 2,
            additionalItemFields: { userGroup: { defaultValue: "all" } },
        });
        const state = {
            blocks: [
                { key: "a", type: "TestBlock", visible: true, selected: false, slideIn: false, props: { text: "A" }, userGroup: "admin" },
                { key: "b", type: "TestBlock2", visible: false, selected: false, slideIn: false, props: { text: "B" }, userGroup: "all" },
            ],
        };

        it("reports its items by key, with their type and visibility", () => {
            expect(blocksBlock.childBlocks?.(state)).toEqual([
                { segment: "a", block: TestBlock, state: { text: "A" }, type: "TestBlock", visible: true },
                { segment: "b", block: TestBlock2, state: { text: "B" }, type: "TestBlock2", visible: false },
            ]);
        });

        it("replaces the state of the item with the given key", () => {
            expect(blocksBlock.replaceChildBlockState?.(state, "b", { text: "Changed" }).blocks[1]).toEqual({
                ...state.blocks[1],
                props: { text: "Changed" },
            });
        });

        it("refuses to replace the state of an item it doesn't have", () => {
            expect(() => blocksBlock.replaceChildBlockState?.(state, "unknown", {})).toThrow('No item with the key "unknown"');
        });

        it("inserts an item with the defaults of the additional item fields", () => {
            const result = blocksBlock.blockList?.insert(state, { type: "TestBlock2", state: { text: "New" }, index: 0 });

            expect(result?.state.blocks).toEqual([
                { key: result?.key, type: "TestBlock2", visible: true, props: { text: "New" }, selected: false, slideIn: true, userGroup: "all" },
                ...state.blocks,
            ]);
            expect(blocksBlock.blockList).toMatchObject({ supportedBlocks: { TestBlock, TestBlock2 }, maxVisibleBlocks: 2 });
        });

        it("inserts an item hidden once the list shows its maximum of visible items", () => {
            const full = { blocks: state.blocks.map((block) => ({ ...block, visible: true })) };

            const result = blocksBlock.blockList?.insert(full, { type: "TestBlock" });

            expect(result?.state.blocks[2]).toMatchObject({ key: result?.key, visible: false, props: {} });
        });

        it("refuses to insert a type it doesn't support", () => {
            expect(() => blocksBlock.blockList?.insert(state, { type: "Unknown" })).toThrow(
                'Unknown block type "Unknown". Supported types: TestBlock, TestBlock2',
            );
        });

        it("removes, moves, shows, and hides items, and refuses to show more than the maximum", () => {
            const list = blocksBlock.blockList;
            const three = { blocks: [...state.blocks, { ...state.blocks[1], key: "c" }] };

            expect(list?.remove(three, "b").blocks.map(({ key }) => key)).toEqual(["a", "c"]);
            expect(list?.move(three, "a", 2).blocks.map(({ key }) => key)).toEqual(["b", "c", "a"]);
            expect(list?.setVisibility(three, "a", false).blocks.map(({ visible }) => visible)).toEqual([false, false, false]);
            expect(() => list?.setVisibility(list.setVisibility(three, "b", true), "c", true)).toThrow(
                'Can\'t show the item "c", because the list shows at most 2 items',
            );
            expect(() => list?.remove(three, "unknown")).toThrow('No item with the key "unknown"');
        });
    });
});
