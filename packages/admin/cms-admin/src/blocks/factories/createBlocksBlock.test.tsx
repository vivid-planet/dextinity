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

        it("sets the items in the given order, keeping the item fields of existing ones and giving a new one the defaults", () => {
            const blocks = blocksBlock.blockList?.setItems(state, [
                { key: "new", type: "TestBlock2", visible: true, state: { text: "New" } },
                { key: "a", type: "TestBlock", visible: false, state: { text: "A" } },
            ]).blocks;

            expect(blocks).toEqual([
                { key: "new", type: "TestBlock2", visible: true, props: { text: "New" }, selected: false, slideIn: true, userGroup: "all" },
                { ...state.blocks[0], visible: false },
            ]);
            expect(blocksBlock.blockList).toMatchObject({ supportedBlocks: { TestBlock, TestBlock2 }, maxVisibleBlocks: 2 });
        });
    });
});
