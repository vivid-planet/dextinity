import type { MixedContentTableBlockData } from "@src/blocks.generated";
import { MixedContentTableBlock } from "@src/common/blocks/MixedContentTableBlock";
import { createDamImage, createTipTapParagraph, createTipTapRichText } from "@src/storybook/blockFixtures";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

type CellValue = MixedContentTableBlockData["table"]["rows"][number]["cellValues"][number]["value"];
type CellBlock = NonNullable<CellValue["block"]>;

function createCell(block: CellBlock): CellValue {
    return { attachedBlocks: [block], activeType: block.type, block };
}

const createTextCell = (text: string) => createCell({ type: "text", props: createTipTapRichText(createTipTapParagraph(text)) });
const createImageCell = (seed: string) => createCell({ type: "image", props: createDamImage({ seed, width: 800, height: 600 }) });
const createPriceCell = (amount?: number) => createCell({ type: "price", props: { amount } });

const table: MixedContentTableBlockData["table"] = {
    columns: [
        { id: "photo", size: "small", highlight: "plain", thickBorders: false, visible: true },
        { id: "name", size: "standard", highlight: "plain", thickBorders: true, visible: true },
        { id: "hourlyRate", size: "small", highlight: "subtle", thickBorders: false, visible: true },
    ],
    rows: [
        {
            id: "header",
            highlight: "prominent",
            thickBorders: true,
            visible: true,
            cellValues: [
                { columnId: "photo", value: createTextCell("Photo") },
                { columnId: "name", value: createTextCell("Name") },
                { columnId: "hourlyRate", value: createTextCell("Hourly rate") },
            ],
        },
        {
            id: "withHourlyRate",
            highlight: "plain",
            thickBorders: false,
            visible: true,
            cellValues: [
                { columnId: "photo", value: createImageCell("jane") },
                { columnId: "name", value: createTextCell("Jane Doe") },
                { columnId: "hourlyRate", value: createPriceCell(95.5) },
            ],
        },
        {
            id: "withoutHourlyRate",
            highlight: "plain",
            thickBorders: false,
            visible: true,
            cellValues: [
                { columnId: "photo", value: createImageCell("john") },
                { columnId: "name", value: createTextCell("John Doe") },
                { columnId: "hourlyRate", value: createPriceCell() },
            ],
        },
    ],
};

const meta: Meta<typeof MixedContentTableBlock> = {
    title: "Blocks/Common/MixedContentTableBlock",
    component: MixedContentTableBlock,
    args: {
        data: { table, responsiveBehavior: "scrollSideways" },
    },
};

export default meta;
type Story = StoryObj<typeof MixedContentTableBlock>;

export const ScrollSideways: Story = {};

export const ListByRow: Story = {
    args: { data: { table, responsiveBehavior: "listByRow" } },
};

export const ListByColumn: Story = {
    args: { data: { table, responsiveBehavior: "listByColumn" } },
};

export const NoResponsiveBehavior: Story = {
    args: { data: { table, responsiveBehavior: "none" } },
};
