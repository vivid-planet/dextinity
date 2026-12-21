import { MemoryRouter } from "react-router";
import { cleanup, render, screen } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlocksConfigProvider } from "../config/BlocksConfigContext";
import type { BlockContext } from "../context/BlockContext";
import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory } from "../types";
import { createOneOfBlock } from "./createOneOfBlock";

vi.mock("../../contentScope/Provider", () => ({ useContentScope: () => ({ scope: { domain: "main" } }) }));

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

    describe("isBlockShownInAddList", () => {
        const TestOneOfBlock = createOneOfBlock({
            name: "testOneOfBlock",
            displayName: "Test One Of Block",
            supportedBlocks: {
                shown: { ...TestBlock, name: "Shown", displayName: "Shown" },
                hidden: { ...TestBlock, name: "Hidden", displayName: "Hidden" },
                unsupported: { ...TestBlock, name: "Unsupported", displayName: "Unsupported" },
            },
            variant: "radio",
        });

        function renderTestOneOfBlock(activeType?: string) {
            render(
                <MemoryRouter>
                    <BlocksConfigProvider
                        isBlockSupported={(block) => block.name !== "Unsupported"}
                        isBlockShownInAddList={(block) => block.name !== "Hidden"}
                    >
                        <TestOneOfBlock.AdminComponent
                            state={{ attachedBlocks: activeType ? [{ type: activeType, props: {} }] : [], activeType }}
                            updateState={() => {}}
                        />
                    </BlocksConfigProvider>
                </MemoryRouter>,
            );
        }

        afterEach(() => {
            cleanup();
        });

        it("doesn't offer a hidden or unsupported block", () => {
            renderTestOneOfBlock();

            expect(screen.queryByLabelText("Shown")).not.toBeNull();
            expect(screen.queryByLabelText("Hidden")).toBeNull();
            expect(screen.queryByLabelText("Unsupported")).toBeNull();
        });

        it("offers a hidden block that is active", () => {
            renderTestOneOfBlock("hidden");

            expect(screen.getByLabelText<HTMLInputElement>("Hidden").checked).toBe(true);
        });
    });
});
