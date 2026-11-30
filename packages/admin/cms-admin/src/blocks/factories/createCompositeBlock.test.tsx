import { describe, expect, it } from "vitest";

import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { createCompositeBlockSelectField } from "../helpers/createCompositeBlockSelectField";
import { BlockCategory } from "../types";
import { createCompositeBlock } from "./createCompositeBlock";

describe("createCompositeBlock", () => {
    it("should override block's values", () => {
        const nameOverride = "override name";
        const block = createCompositeBlock(
            {
                name: "testCompositeBlock",
                displayName: "Test List Block",
                blocks: {},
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
        const HeadingBlock = {
            ...createBlockSkeleton(),
            category: BlockCategory.TextAndContent,
            name: "Heading",
            displayName: "Heading",
            defaultValues: () => ({ text: "" }),
        };
        const CompositeBlock = createCompositeBlock({
            name: "Teaser",
            displayName: "Teaser",
            blocks: {
                heading: { block: HeadingBlock },
                overlay: { block: createCompositeBlockSelectField<number>({ defaultValue: 50, options: [{ value: 50, label: "50%" }] }) },
            },
        });
        const state = { heading: { text: "Hello" }, overlay: 50 };

        it("should list the blocks but not the fields", () => {
            expect(CompositeBlock.childBlocks?.(state)).toEqual([{ key: "heading", block: HeadingBlock, state: { text: "Hello" } }]);
        });

        it("should update a block", () => {
            expect(CompositeBlock.updateChildBlock?.(state, "heading", { text: "New" })).toEqual({ heading: { text: "New" }, overlay: 50 });
            expect(() => CompositeBlock.updateChildBlock?.(state, "overlay", 10)).toThrow('No child block with the key "overlay"');
        });
    });
});
