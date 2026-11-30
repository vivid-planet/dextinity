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
        const TestBlock = {
            ...createBlockSkeleton(),
            category: BlockCategory.TextAndContent,
            name: "title",
            displayName: "Title",
            defaultValues: () => ({ text: "" }),
        };
        const compositeBlock = createCompositeBlock({
            name: "testCompositeBlock",
            displayName: "Composite",
            blocks: {
                title: { block: TestBlock },
                subtitle: { block: TestBlock },
                alignment: {
                    block: createCompositeBlockSelectField<string>({
                        defaultValue: "left",
                        options: [{ value: "left", label: "Left" }],
                    }),
                },
            },
        });
        const state = { title: { text: "Title" }, subtitle: { text: "Subtitle" }, alignment: "left" };

        it("reports its block fields by name, but not the fields holding a value", () => {
            expect(compositeBlock.childBlocks?.(state)).toEqual([
                { segment: "title", block: TestBlock, state: { text: "Title" } },
                { segment: "subtitle", block: TestBlock, state: { text: "Subtitle" } },
            ]);
        });

        it("replaces the state of the block field with the given name", () => {
            expect(compositeBlock.replaceChildBlockState?.(state, "subtitle", { text: "Changed" })).toEqual({
                ...state,
                subtitle: { text: "Changed" },
            });
        });

        it("refuses to replace the state of a child block it doesn't have", () => {
            expect(() => compositeBlock.replaceChildBlockState?.(state, "alignment", "right")).toThrow('No child block "alignment"');
        });
    });
});
