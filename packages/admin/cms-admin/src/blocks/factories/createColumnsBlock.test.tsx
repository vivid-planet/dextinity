import { describe, expect, it } from "vitest";

import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory } from "../types";
import { createColumnsBlock } from "./createColumnsBlock";

describe("createColumnsBlock", () => {
    const TestBlock = {
        ...createBlockSkeleton(),
        category: BlockCategory.TextAndContent,
        name: "title",
        displayName: "Title",
        defaultValues: () => ({}),
    };

    it("should override block's values", () => {
        const nameOverride = "override name";
        const block = createColumnsBlock(
            {
                name: "testColumnsBlock",
                displayName: "Test List Block",
                contentBlock: TestBlock,
                layouts: [{ name: "test", columns: 1, label: "Test", preview: <div /> }],
            },
            (block) => {
                block.name = nameOverride;
                return block;
            },
        );
        expect(block.name).toBe(nameOverride);
    });

    describe("child blocks", () => {
        const layout = { name: "2-columns", columns: 2, label: "Two columns", preview: <div /> };
        const columnsBlock = createColumnsBlock({ name: "testColumnsBlock", displayName: "Columns", contentBlock: TestBlock, layouts: [layout] });
        const state = {
            layout,
            columns: [
                { key: "a", visible: true, selected: false, slideIn: false, props: { text: "A" } },
                { key: "b", visible: false, selected: false, slideIn: false, props: { text: "B" } },
            ],
        };

        it("reports its columns by key, but no block list, because the layout decides the number of columns", () => {
            expect(columnsBlock.childBlocks?.(state)).toEqual([
                { segment: "a", block: TestBlock, state: { text: "A" }, type: "title", visible: true },
                { segment: "b", block: TestBlock, state: { text: "B" }, type: "title", visible: false },
            ]);
            expect(columnsBlock.blockList).toBeUndefined();
        });

        it("replaces the state of the column with the given key", () => {
            expect(columnsBlock.replaceChildBlockState?.(state, "b", { text: "Changed" }).columns[1]).toEqual({
                ...state.columns[1],
                props: { text: "Changed" },
            });
        });

        it("refuses to replace the state of a child block it doesn't have", () => {
            expect(() => columnsBlock.replaceChildBlockState?.(state, "unknown", {})).toThrow('No item with the key "unknown"');
        });
    });
});
