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
        const block = createOneOfBlock({
            name: "testOneOfBlock",
            displayName: "Test One Of Block",
            supportedBlocks: { internal: TestBlock, external: TestBlock },
        });
        const state = {
            attachedBlocks: [
                { type: "internal", props: { id: "1" } },
                { type: "external", props: { url: "https://example.com" } },
            ],
            activeType: "external",
        };

        it("should list only the active variant", () => {
            expect(block.childBlocks?.(state)).toEqual([{ key: "external", block: TestBlock, state: { url: "https://example.com" } }]);
            expect(block.childBlocks?.({ attachedBlocks: [], activeType: undefined })).toEqual([]);
        });

        it("should update only the active variant", () => {
            expect(block.updateChildBlock?.(state, "external", { url: "https://example.org" }).attachedBlocks[1].props).toEqual({
                url: "https://example.org",
            });
            expect(() => block.updateChildBlock?.(state, "internal", {})).toThrow('No child block with the key "internal"');
        });
    });
});
