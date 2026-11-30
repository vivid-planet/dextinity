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
        const HeadingBlock = { ...TestBlock, name: "Heading", defaultValues: () => ({ text: "Default" }) };
        const ImageBlock = { ...TestBlock, name: "Image", defaultValues: () => ({ damFileId: undefined }) };
        const BlocksBlock = createBlocksBlock<{ userGroup: string }>({
            name: "Content",
            supportedBlocks: { heading: HeadingBlock, image: ImageBlock },
            additionalItemFields: { userGroup: { defaultValue: "all" } },
            maxVisibleBlocks: 2,
        });
        const createItem = (key: string, visible = true) => ({
            key,
            type: "heading",
            visible,
            selected: false,
            slideIn: false,
            props: { text: key },
            userGroup: "all",
        });
        const state = { blocks: [createItem("a"), createItem("b", false)] };

        it("should list its items", () => {
            expect(BlocksBlock.childBlocks?.(state)).toEqual([
                { key: "a", block: HeadingBlock, state: { text: "a" }, type: "heading", visible: true },
                { key: "b", block: HeadingBlock, state: { text: "b" }, type: "heading", visible: false },
            ]);
        });

        it("should update an item's state", () => {
            const updated = BlocksBlock.updateChildBlock?.(state, "b", { text: "New" });

            expect(updated?.blocks.map((item) => item.props)).toEqual([{ text: "a" }, { text: "New" }]);
            expect(() => BlocksBlock.updateChildBlock?.(state, "unknown", {})).toThrow('No item with the key "unknown"');
        });

        it("should insert an item with the default values", () => {
            const result = BlocksBlock.childBlockList?.insert(state, { type: "heading", index: 0 });

            expect(result?.state.blocks[0]).toEqual({
                key: result?.key,
                type: "heading",
                visible: true,
                selected: false,
                slideIn: true,
                props: { text: "Default" },
                userGroup: "all",
            });
            expect(result?.state.blocks.slice(1)).toEqual(state.blocks);
        });

        it("should append an inserted item with the given state, hidden once the visible items are at their maximum", () => {
            const full = { blocks: [createItem("a"), createItem("b")] };
            const result = BlocksBlock.childBlockList?.insert(full, { type: "image", state: { damFileId: "1" } });

            expect(result?.state.blocks[2]).toMatchObject({ key: result?.key, type: "image", visible: false, props: { damFileId: "1" } });
        });

        it("should refuse to insert a type it doesn't support", () => {
            expect(() => BlocksBlock.childBlockList?.insert(state, { type: "video" })).toThrow(
                'Unknown block type "video". Supported types: heading, image',
            );
            expect(() => BlocksBlock.childBlockList?.insert(state, {})).toThrow('Unknown block type "undefined"');
        });

        it("should remove, move, and show items", () => {
            const list = BlocksBlock.childBlockList;
            const three = { blocks: [createItem("a"), createItem("b", false), createItem("c", false)] };

            expect(list?.remove(three, "b").blocks.map((item) => item.key)).toEqual(["a", "c"]);
            expect(list?.move(three, "a", 2).blocks.map((item) => item.key)).toEqual(["b", "c", "a"]);
            expect(list?.setVisibility(three, "b", true).blocks.map((item) => item.visible)).toEqual([true, true, false]);
            expect(() => list?.setVisibility(list.setVisibility(three, "b", true), "c", true)).toThrow(
                'Can\'t show the item "c", because 2 items are visible already, the maximum',
            );
        });
    });
});
