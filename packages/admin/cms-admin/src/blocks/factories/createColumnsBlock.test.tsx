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

    it("should list and update its columns as child blocks", () => {
        const block = createColumnsBlock({
            name: "testColumnsBlock",
            displayName: "Test Columns Block",
            contentBlock: TestBlock,
            layouts: [{ name: "test", columns: 2, label: "Test", preview: <div /> }],
        });
        const column = (key: string) => ({ key, visible: true, selected: false, slideIn: false, props: { text: key } });
        const state = { layout: { name: "test", columns: 2, label: "Test", preview: <div /> }, columns: [column("a"), column("b")] };

        expect(block.childBlocks?.(state)).toEqual([
            { key: "a", block: TestBlock, state: { text: "a" }, visible: true },
            { key: "b", block: TestBlock, state: { text: "b" }, visible: true },
        ]);
        expect(block.updateChildBlock?.(state, "b", { text: "New" }).columns[1].props).toEqual({ text: "New" });
    });
});
