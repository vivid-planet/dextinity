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

    describe("getChildren", () => {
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
        const childOf = (blocksState: typeof state, segment: string) => {
            const child = blocksBlock.getChildren?.(blocksState).children.find((candidate) => candidate.segment === segment);
            if (!child?.listItem) {
                throw new Error(`No list item "${segment}"`);
            }
            return { ...child, listItem: child.listItem };
        };

        it("reports its items by key, as list items with their type and visibility", () => {
            const { children, list } = blocksBlock.getChildren?.(state) ?? { children: [] };

            expect(
                children.map(({ segment, block, state, listItem }) => ({ segment, block, state, type: listItem?.type, visible: listItem?.visible })),
            ).toEqual([
                { segment: "a", block: TestBlock, state: { text: "A" }, type: "TestBlock", visible: true },
                { segment: "b", block: TestBlock2, state: { text: "B" }, type: "TestBlock2", visible: false },
            ]);
            expect(list).toMatchObject({ supportedBlocks: { TestBlock, TestBlock2 }, maxVisibleBlocks: 2 });
        });

        it("replaces the state of an item, keeping its other fields", () => {
            expect(childOf(state, "b").replaceState({ text: "Changed" }).blocks[1]).toEqual({ ...state.blocks[1], props: { text: "Changed" } });
        });

        it("inserts an item with the defaults of the additional item fields", () => {
            const result = blocksBlock.getChildren?.(state).list?.insert({ type: "TestBlock2", state: { text: "New" }, index: 0 });

            expect(result?.state.blocks).toEqual([
                { key: result?.key, type: "TestBlock2", visible: true, props: { text: "New" }, selected: false, slideIn: true, userGroup: "all" },
                ...state.blocks,
            ]);
        });

        it("inserts an item hidden once the list shows its maximum of visible items", () => {
            const full = { blocks: state.blocks.map((block) => ({ ...block, visible: true })) };

            const result = blocksBlock.getChildren?.(full).list?.insert({ type: "TestBlock" });

            expect(result?.state.blocks[2]).toMatchObject({ key: result?.key, visible: false, props: {} });
        });

        it("refuses to insert a type it doesn't support", () => {
            expect(() => blocksBlock.getChildren?.(state).list?.insert({ type: "Unknown" })).toThrow(
                'Unknown block type "Unknown". Supported types: TestBlock, TestBlock2',
            );
        });

        it("removes, moves, shows, and hides items, and refuses to show more than the maximum", () => {
            const three = { blocks: [...state.blocks, { ...state.blocks[1], key: "c" }] };

            expect(
                childOf(three, "b")
                    .listItem.remove()
                    .blocks.map(({ key }) => key),
            ).toEqual(["a", "c"]);
            expect(
                childOf(three, "a")
                    .listItem.move(2)
                    .blocks.map(({ key }) => key),
            ).toEqual(["b", "c", "a"]);
            expect(
                childOf(three, "a")
                    .listItem.setVisibility(false)
                    .blocks.map(({ visible }) => visible),
            ).toEqual([false, false, false]);
            expect(() => childOf(childOf(three, "b").listItem.setVisibility(true), "c").listItem.setVisibility(true)).toThrow(
                'Can\'t show the item "c", because the list shows at most 2 items',
            );
        });
    });
});
