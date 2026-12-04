import { MockedProvider } from "@apollo/client/testing";
import { MemoryRouter } from "react-router-dom";
import { render } from "test-utils";
import { describe, expect, it } from "vitest";

import { DextinityConfigProvider } from "../../config/DextinityConfigContext";
import type { BlockContext } from "../context/BlockContext";
import { createBlockSkeleton } from "../helpers/createBlockSkeleton";
import { BlockCategory, type BlockInterface, type ReadOnlyBlockRenderInterface } from "../types";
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

    it("renders the read-only view of the active block", () => {
        const PriceBlock: BlockInterface<unknown, { amount: string }> & ReadOnlyBlockRenderInterface<{ amount: string }> = {
            ...createBlockSkeleton(),
            name: "Price",
            defaultValues: () => ({ amount: "" }),
            ReadOnlyComponent: ({ state }) => <span>{`EUR ${state.amount}`}</span>,
        };
        const block = createOneOfBlock({
            name: "testOneOfBlock",
            supportedBlocks: { text: TestBlock, price: PriceBlock },
        });

        const rendered = render(
            <block.ReadOnlyComponent
                state={{
                    attachedBlocks: [
                        { type: "text", props: {} },
                        { type: "price", props: { amount: "12.50" } },
                    ],
                    activeType: "price",
                }}
            />,
        );

        expect(rendered.getByText("EUR 12.50")).toBeTruthy();
    });

    it("renders the preview content of an active block without a read-only view", () => {
        const FileNameBlock: BlockInterface<unknown, { fileName: string }> = {
            ...createBlockSkeleton(),
            name: "FileName",
            defaultValues: () => ({ fileName: "" }),
            previewContent: (state) => [{ type: "text", content: state.fileName }],
        };
        const block = createOneOfBlock({
            name: "testOneOfBlock",
            supportedBlocks: { file: FileNameBlock },
        });

        const rendered = render(
            <MemoryRouter>
                <MockedProvider>
                    <DextinityConfigProvider
                        apiUrl=""
                        graphQLApiUrl=""
                        adminUrl=""
                        dam={{ uploadsMaxFileSize: 1, allowedImageAspectRatios: [], maxSrcResolution: 1 }}
                    >
                        <block.ReadOnlyComponent
                            state={{ attachedBlocks: [{ type: "file", props: { fileName: "product.jpg" } }], activeType: "file" }}
                        />
                    </DextinityConfigProvider>
                </MockedProvider>
            </MemoryRouter>,
        );

        expect(rendered.getByText("product.jpg")).toBeTruthy();
    });
});
