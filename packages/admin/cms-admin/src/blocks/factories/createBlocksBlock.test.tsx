import { readClipboardText, Stack } from "@dextinity/admin";
import { createMemoryHistory } from "history";
import { useState } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Route, Router } from "react-router";
import { cleanup, fireEvent, render, screen, waitFor, within } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlocksConfigProvider } from "../config/BlocksConfigContext";
import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory, type BlockInterface, type BlockState } from "../types";
import { createBlocksBlock } from "./createBlocksBlock";

vi.mock(import("@dextinity/admin"), async (importOriginal) => ({
    ...(await importOriginal()),
    readClipboardText: vi.fn(),
}));

vi.mock("../../config/DextinityConfigContext", () => ({ useDextinityConfig: () => ({ dam: { scopeParts: [] } }) }));
vi.mock("../../contentScope/Provider", () => ({ useContentScope: () => ({ scope: { domain: "main" } }) }));
vi.mock("../context/useBlockContext", () => ({ useBlockContext: () => ({}) }));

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

    describe("isBlockShownInAddList", () => {
        const createTestBlock = (name: string): BlockInterface => ({
            ...createBlockSkeleton(),
            category: BlockCategory.TextAndContent,
            name,
            displayName: name,
            defaultValues: () => ({}),
        });

        const ShownBlock = createTestBlock("Shown");
        const HiddenBlock = createTestBlock("Hidden");
        const UnsupportedBlock = createTestBlock("Unsupported");
        const HiddenParentBlock = createBlocksBlock({
            name: "HiddenParent",
            displayName: "HiddenParent",
            supportedBlocks: { shown: ShownBlock, hidden: HiddenBlock },
        });

        const TestBlocksBlock = createBlocksBlock({
            name: "TestBlocks",
            supportedBlocks: { shown: ShownBlock, hidden: HiddenBlock, unsupported: UnsupportedBlock, hiddenParent: HiddenParentBlock },
        });

        type TestBlocksBlockState = BlockState<typeof TestBlocksBlock>;

        let currentState: TestBlocksBlockState;

        function TestBlocksBlockAdminComponent() {
            const [state, setState] = useState<TestBlocksBlockState>(TestBlocksBlock.defaultValues());
            currentState = state;

            return <TestBlocksBlock.AdminComponent state={state} updateState={setState} />;
        }

        function renderTestBlocksBlock() {
            render(
                <Router history={createMemoryHistory({ initialEntries: ["/page/edit"] })}>
                    <Route path="/page/edit">
                        <BlocksConfigProvider
                            isBlockSupported={(block) => block.name !== UnsupportedBlock.name}
                            isBlockShownInAddList={(block) => block.name !== HiddenBlock.name && block.name !== HiddenParentBlock.name}
                        >
                            <DndProvider backend={HTML5Backend}>
                                <Stack topLevelTitle="Page">
                                    <TestBlocksBlockAdminComponent />
                                </Stack>
                            </DndProvider>
                        </BlocksConfigProvider>
                    </Route>
                </Router>,
            );
        }

        function mockClipboard(blocks: Array<{ name: string; output: unknown }>) {
            vi.mocked(readClipboardText).mockResolvedValue(
                JSON.stringify({ contentScope: { domain: "main" }, blocks: blocks.map((block) => ({ ...block, visible: true })) }),
            );
        }

        function paste() {
            // The paste icon button has no accessible name. It's the only enabled one while no block is selected.
            const [pasteButton] = screen.getAllByRole("button", { name: "" }).filter((button) => !button.hasAttribute("disabled"));
            fireEvent.click(pasteButton);
        }

        const pastedTypes = () => currentState.blocks.map((block) => block.type);

        afterEach(() => {
            cleanup();
            vi.clearAllMocks();
        });

        it("doesn't show a hidden or unsupported block in the add block drawer", async () => {
            renderTestBlocksBlock();

            fireEvent.click(screen.getByText("Add block"));
            const drawer = await screen.findByRole("presentation");

            expect(within(drawer).queryByText("Shown")).not.toBeNull();
            expect(within(drawer).queryByText("Hidden")).toBeNull();
            expect(within(drawer).queryByText("HiddenParent")).toBeNull();
            expect(within(drawer).queryByText("Unsupported")).toBeNull();
        });

        it("pastes a hidden block", async () => {
            mockClipboard([{ name: "Hidden", output: {} }]);
            renderTestBlocksBlock();

            paste();

            await waitFor(() => expect(pastedTypes()).toEqual(["hidden"]));
        });

        it("pastes a hidden block together with other blocks", async () => {
            mockClipboard([
                { name: "Shown", output: {} },
                { name: "Hidden", output: {} },
            ]);
            renderTestBlocksBlock();

            paste();

            await waitFor(() => expect(pastedTypes()).toEqual(["shown", "hidden"]));
        });

        it("pastes a hidden block nested in a hidden parent block", async () => {
            mockClipboard([{ name: "HiddenParent", output: { blocks: [{ key: "child", type: "hidden", visible: true, props: {} }] } }]);
            renderTestBlocksBlock();

            paste();

            await waitFor(() => expect(pastedTypes()).toEqual(["hiddenParent"]));
            expect(currentState.blocks[0].props.blocks.map((block: { type: string }) => block.type)).toEqual(["hidden"]);
        });

        it("doesn't paste an unsupported block", async () => {
            mockClipboard([{ name: "Unsupported", output: {} }]);
            renderTestBlocksBlock();

            paste();

            await screen.findByText("Blocks from clipboard aren't allowed here");
            expect(pastedTypes()).toEqual([]);
        });
    });
});
