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

        it("inserts an item of the list's block with the defaults, hidden once the list shows its maximum of visible items", () => {
            const result = listBlock.blockList?.insert(state, { type: "title", state: { text: "New" } });

            expect(result?.state.blocks).toEqual([
                state.blocks[0],
                { key: result?.key, visible: false, props: { text: "New" }, selected: false, slideIn: true, userGroup: "all" },
            ]);
            expect(() => listBlock.blockList?.insert(state, { type: "other" })).toThrow('Unknown block type "other". Supported types: title');
        });

        it("refuses to hide or remove an item that would leave fewer visible items than the minimum", () => {
            const minimumListBlock = createListBlock({ name: "testListBlock", block: TestListItemBlock, minVisibleBlocks: 1 });

            expect(() => minimumListBlock.blockList?.setVisibility(state, "a", false)).toThrow(
                'Can\'t hide or remove the item "a", because the list must show at least 1 items',
            );
            expect(() => minimumListBlock.blockList?.remove(state, "a")).toThrow('Can\'t hide or remove the item "a"');
        });
    });
});
