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
        const ItemBlock = { ...TestListItemBlock, defaultValues: () => ({ title: "Default" }) };
        const ListBlock = createListBlock({ name: "Stage", block: ItemBlock, maxVisibleBlocks: 1 });
        const state = { blocks: [{ key: "a", visible: true, selected: false, slideIn: false, props: { title: "a" } }] };

        it("should list its items", () => {
            expect(ListBlock.childBlocks?.(state)).toEqual([{ key: "a", block: ItemBlock, state: { title: "a" }, visible: true }]);
            expect(ListBlock.childBlockList?.block).toBe(ItemBlock);
        });

        it("should update an item's state", () => {
            expect(ListBlock.updateChildBlock?.(state, "a", { title: "New" }).blocks[0].props).toEqual({ title: "New" });
        });

        it("should insert an item, hidden once the visible items are at their maximum", () => {
            const result = ListBlock.childBlockList?.insert(state, { index: 0 });

            expect(result?.state.blocks.map((item) => item.key)).toEqual([result?.key, "a"]);
            expect(result?.state.blocks[0]).toMatchObject({ visible: false, slideIn: true, props: { title: "Default" } });
        });
    });
});
