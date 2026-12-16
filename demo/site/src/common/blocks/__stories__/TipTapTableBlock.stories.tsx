import type { TipTapTableBlockData } from "@src/blocks.generated";
import { TipTapTableBlock } from "@src/common/blocks/TipTapTableBlock";
import { createTipTapParagraph, createTipTapRichText } from "@src/storybook/blockFixtures";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, within } from "storybook/test";

const columnIds = ["product", "price", "availability"];

const createTable = (cellTexts: string[][]): TipTapTableBlockData["table"] => ({
    columns: columnIds.map((id) => ({ id, size: "standard", highlighted: id === "price" })),
    rows: cellTexts.map((cells, rowIndex) => ({
        id: `row${rowIndex}`,
        highlighted: rowIndex === 0,
        cellValues: cells.map((text, columnIndex) => ({
            columnId: columnIds[columnIndex],
            value: text === "" ? createTipTapRichText() : createTipTapRichText(createTipTapParagraph(text)),
        })),
    })),
});

const table = createTable([
    ["Product", "Price", "Availability"],
    ["Product A", "€ 19.99", "In stock"],
    ["Product B", "€ 29.99", "Sold out"],
    ["Product C", "€ 39.99", "In stock"],
]);

const tableWithEmptyCornerCell = createTable([
    ["", "Price", "Availability"],
    ["Product A", "€ 19.99", "In stock"],
    ["Product B", "€ 29.99", "Sold out"],
    ["Product C", "€ 39.99", "In stock"],
]);

const getTableGrid = (canvasElement: HTMLElement) => within(within(canvasElement).getAllByRole("table", { hidden: true })[0]);

const meta: Meta<typeof TipTapTableBlock> = {
    title: "Blocks/Common/TipTapTableBlock",
    component: TipTapTableBlock,
    args: {
        data: { table, responsiveBehavior: "scrollSideways" },
    },
};

export default meta;
type Story = StoryObj<typeof TipTapTableBlock>;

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

export const ListByRowWithEmptyCornerCell: Story = {
    args: { data: { table: tableWithEmptyCornerCell, responsiveBehavior: "listByRow" } },
    play: async ({ canvasElement }) => {
        const tableGrid = getTableGrid(canvasElement);
        await expect(tableGrid.getAllByRole("columnheader", { hidden: true })).toHaveLength(2);
        await expect(tableGrid.queryAllByRole("rowheader", { hidden: true })).toHaveLength(0);
    },
};

export const ListByColumnWithEmptyCornerCell: Story = {
    args: { data: { table: tableWithEmptyCornerCell, responsiveBehavior: "listByColumn" } },
    play: async ({ canvasElement }) => {
        const tableGrid = getTableGrid(canvasElement);
        await expect(tableGrid.getAllByRole("rowheader", { hidden: true })).toHaveLength(3);
        await expect(tableGrid.queryAllByRole("columnheader", { hidden: true })).toHaveLength(0);
    },
};
