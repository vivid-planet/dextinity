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

    describe("getChildren", () => {
        const oneOfBlock = createOneOfBlock({ name: "testOneOfBlock", supportedBlocks: { first: TestBlock, second: TestBlock } });
        const state = {
            attachedBlocks: [
                { type: "first", props: { text: "First" } },
                { type: "second", props: { text: "Second" } },
            ],
            activeType: "first",
        };

        it("reports its attached variants by type, without a list", () => {
            const { children, list } = oneOfBlock.getChildren?.(state) ?? { children: [] };

            expect(children.map(({ segment, block, state, listItem }) => ({ segment, block, state, listItem }))).toEqual([
                { segment: "first", block: TestBlock, state: { text: "First" }, listItem: undefined },
                { segment: "second", block: TestBlock, state: { text: "Second" }, listItem: undefined },
            ]);
            expect(list).toBeUndefined();
        });

        it("replaces the state of a variant, keeping the active type", () => {
            expect(oneOfBlock.getChildren?.(state).children[1].replaceState({ text: "Changed" })).toEqual({
                attachedBlocks: [state.attachedBlocks[0], { type: "second", props: { text: "Changed" } }],
                activeType: "first",
            });
        });
    });
});
