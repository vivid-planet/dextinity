// eslint-disable-next-line no-restricted-imports
import { DataGridPro } from "@mui/x-data-grid-pro";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { type PropsWithChildren, useState } from "react";
import { expect, screen, waitFor } from "storybook/test";

import { DextinityConfigProvider, useDextinityConfig } from "../../config/DextinityConfigContext";
import { DamImageBlock } from "../../dam/blocks/DamImageBlock";
import { createTableBlock } from "../createTableBlock";
import { createOneOfBlock } from "../factories/createOneOfBlock";
import { createTipTapRichTextBlock } from "../tipTap/createTipTapRichTextBlock";

const TextBlock = { ...createTipTapRichTextBlock(), displayName: "Text" };

const CellBlock = createOneOfBlock({
    name: "TableCell",
    supportedBlocks: { text: TextBlock, image: DamImageBlock },
    allowEmpty: false,
});

const TableBlock = createTableBlock({ cellBlock: CellBlock });

const createTextCellInput = (text: string) => ({
    attachedBlocks: [
        {
            type: "text",
            props: {
                tipTapContent: {
                    type: "doc",
                    content: [{ type: "textBlock", attrs: { textBlock: "paragraph" }, content: [{ type: "text", text }] }],
                },
            },
        },
    ],
    activeType: "text",
});

const createImageCellInput = (name: string) => ({
    attachedBlocks: [
        {
            type: "image",
            props: {
                attachedBlocks: [
                    {
                        type: "pixelImage",
                        props: {
                            damFile: {
                                id: `${name}-id`,
                                name: `${name}.jpg`,
                                altText: name,
                                size: 120000,
                                mimetype: "image/jpeg",
                                contentHash: name,
                                archived: false,
                                image: { width: 800, height: 600, cropArea: { focalPoint: "SMART" } },
                                fileUrl: `/dam/files/${name}.jpg`,
                            },
                        },
                    },
                ],
                activeType: "pixelImage",
            },
        },
    ],
    activeType: "image",
});

const products = TableBlock.input2State({
    columns: [
        { id: "photo", size: "small", highlighted: false },
        { id: "product", size: "standard", highlighted: false },
    ],
    rows: [
        {
            id: "espresso-machine",
            highlighted: false,
            cellValues: [
                { columnId: "photo", value: createImageCellInput("espresso-machine") },
                { columnId: "product", value: createTextCellInput("Espresso machine") },
            ],
        },
    ],
});

function TableBlockOneOfCellStory() {
    const [state, setState] = useState(products);

    return <TableBlock.AdminComponent state={state} updateState={setState} />;
}

function AbsoluteApiUrl({ children }: PropsWithChildren) {
    const config = useDextinityConfig();

    // The image blocks build the DAM preview URL with `new URL()`, which needs an absolute API URL
    return (
        <DextinityConfigProvider {...config} apiUrl={window.location.origin}>
            {children}
        </DextinityConfigProvider>
    );
}

const withAbsoluteApiUrl: Decorator = (Story) => (
    <AbsoluteApiUrl>
        <Story />
    </AbsoluteApiUrl>
);

const config: Meta<typeof TableBlockOneOfCellStory> = {
    component: TableBlockOneOfCellStory,
    title: "Debug/blocks/TableBlock/One-of cell",
    tags: ["!autodocs"],
    decorators: [withAbsoluteApiUrl],
    parameters: {
        dataGrid: { component: DataGridPro },
    },
};

export default config;

type Story = StoryObj<typeof config>;

/**
 * Each cell of this table can contain text or an image. Double-click a cell to change its type in the cell editor.
 *
 * The image is a placeholder served by a mock of the DAM.
 */
export const ImageCellShowsItsThumbnail: Story = {
    play: async () => {
        await screen.findByText("Espresso machine", undefined, { timeout: 5000 });

        await waitFor(() => {
            const thumbnail = document.querySelector<HTMLImageElement>('img[src*="/dam/images/preview/espresso-machine-id/"]');
            expect(thumbnail?.naturalWidth).toBeGreaterThan(0);
        });
    },
};
