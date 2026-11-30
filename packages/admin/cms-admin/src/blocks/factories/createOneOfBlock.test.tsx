import { describe, expect, it } from "vitest";

import type { BlockContext } from "../context/BlockContext";
import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory } from "../types";
import { createOneOfBlock } from "./createOneOfBlock";

describe("createOneOfBlock", () => {
    const TestBlock = {
        ...createBlockSkeleton(),
        category: BlockCategory.TextAndContent,
        name: "title",
        displayName: "Title",
        defaultValues: () => ({}),
    };

    it("should override block's values", () => {
        const nameOverride = "override name";
        const block = createOneOfBlock(
            {
                name: "testBlocksBlock",
                displayName: "Test List Block",
                supportedBlocks: { TestContentBlock: TestBlock },
            },
            (block) => {
                block.name = nameOverride;
                return block;
            },
        );
        expect(block.name).toBe(nameOverride);
    });

    it("should name the attached types when activeType has no entry in attachedBlocks", () => {
        const block = createOneOfBlock({
            name: "testOneOfBlock",
            displayName: "Test One Of Block",
            supportedBlocks: { internal: TestBlock, external: TestBlock },
        });

        expect(() => block.previewContent({ attachedBlocks: [{ type: "internal", props: {} }], activeType: "external" }, {} as BlockContext)).toThrow(
            'activeType "external" has no entry in attachedBlocks, which holds: "internal".',
        );
        expect(() => block.previewContent({ attachedBlocks: [], activeType: "external" }, {} as BlockContext)).toThrow(
            'activeType "external" has no entry in attachedBlocks, which is empty.',
        );
    });

    it("should keep additional fields in output2State", async () => {
        const block = createOneOfBlock({
            name: "testOneOfBlock",
            displayName: "Test One Of Block",
            supportedBlocks: { internal: TestBlock },
        });
        const state = { title: "Link title", attachedBlocks: [{ type: "internal", props: {} }], activeType: "internal" };

        await expect(block.output2State(block.state2Output(state), {} as BlockContext)).resolves.toEqual(state);
    });

    describe("child blocks", () => {
        const oneOfBlock = createOneOfBlock({ name: "testOneOfBlock", supportedBlocks: { first: TestBlock, second: TestBlock } });
        const state = {
            attachedBlocks: [
                { type: "first", props: { text: "First" } },
                { type: "second", props: { text: "Second" } },
            ],
            activeType: "first",
        };

        it("reports its attached variants by type", () => {
            expect(oneOfBlock.childBlocks?.(state)).toEqual([
                { segment: "first", block: TestBlock, state: { text: "First" } },
                { segment: "second", block: TestBlock, state: { text: "Second" } },
            ]);
        });

        it("replaces the state of the variant of the given type, keeping the active type", () => {
            expect(oneOfBlock.replaceChildBlockState?.(state, "second", { text: "Changed" })).toEqual({
                attachedBlocks: [state.attachedBlocks[0], { type: "second", props: { text: "Changed" } }],
                activeType: "first",
            });
        });

        it("refuses to replace the state of a child block it doesn't have", () => {
            expect(() => oneOfBlock.replaceChildBlockState?.(state, "third", {})).toThrow('No attached block of the type "third"');
        });
    });
});
