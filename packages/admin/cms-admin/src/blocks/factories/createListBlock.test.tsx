import { describe, expect, it } from "vitest";

import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory } from "../types";
import { createListBlock } from "./createListBlock";

describe("createListBlock", () => {
    const TestListItemBlock = {
        ...createBlockSkeleton(),
        category: BlockCategory.TextAndContent,
        name: "title",
        displayName: "Title",
        defaultValues: () => ({}),
    };

    it("should override block's values", () => {
        const nameOverride = "override name";
        const block = createListBlock(
            {
                name: "testListBlock",
                displayName: "Test List Block",
                itemName: "item",
                itemsName: "items",
                minVisibleBlocks: 1,
                maxVisibleBlocks: 3,
                createDefaultListEntry: true,
                block: TestListItemBlock,
            },
            (block) => {
                block.name = nameOverride;
                return block;
            },
        );
        expect(block.name).toBe(nameOverride);
    });

    describe("child blocks", () => {
        const listBlock = createListBlock({
            name: "testListBlock",
            block: TestListItemBlock,
            maxVisibleBlocks: 1,
            additionalItemFields: { userGroup: { defaultValue: "all" } },
        });
        const state = {
            blocks: [{ key: "a", visible: true, selected: false, slideIn: false, props: { text: "A" }, userGroup: "admin" }],
        };

        it("reports its items by key, typed with the name of the list's block", () => {
            expect(listBlock.childBlocks?.(state)).toEqual([
                { segment: "a", block: TestListItemBlock, state: { text: "A" }, type: "title", visible: true },
            ]);
            expect(listBlock.blockList).toMatchObject({ supportedBlocks: { title: TestListItemBlock }, maxVisibleBlocks: 1 });
        });

        it("replaces the state of the item with the given key", () => {
            expect(listBlock.replaceChildBlockState?.(state, "a", { text: "Changed" }).blocks).toEqual([
                { ...state.blocks[0], props: { text: "Changed" } },
            ]);
        });

        it("sets the items in the given order, keeping the item fields of existing ones and giving a new one the defaults", () => {
            const blocks = listBlock.blockList?.setItems(state, [
                { key: "a", type: "title", visible: false, state: { text: "A" } },
                { key: "new", type: "title", visible: true, state: { text: "New" } },
            ]).blocks;

            expect(blocks).toEqual([
                { ...state.blocks[0], visible: false },
                { key: "new", visible: true, props: { text: "New" }, selected: false, slideIn: false, userGroup: "all" },
            ]);
        });
    });
});
