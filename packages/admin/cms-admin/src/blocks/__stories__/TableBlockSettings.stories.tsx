// eslint-disable-next-line no-restricted-imports
import { DataGridPro } from "@mui/x-data-grid-pro";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen } from "storybook/test";

import { createTableBlock } from "../createTableBlock";
import { createTableSettings } from "../table/createTableSettings";
import { columnWidthSetting, highlightSetting } from "../table/defaultTableSettings";
import { createTipTapRichTextBlock } from "../tipTap/createTipTapRichTextBlock";
import type { BlockInputApi } from "../types";

const RichTextBlock = createTipTapRichTextBlock();

const columnSettings = createTableSettings({
    ...columnWidthSetting,
    hiddenBelow: {
        type: "select",
        label: "Hidden below",
        options: [
            { value: "never", label: "Never" },
            { value: "tablet", label: "Tablet" },
            { value: "desktop", label: "Desktop" },
        ],
        defaultValue: "never",
    },
});

const rowSettings = createTableSettings({
    ...highlightSetting,
    soldOut: { type: "checkbox", label: "Sold out", defaultValue: false },
    badges: {
        type: "multiSelect",
        label: "Badges",
        options: [
            { value: "new", label: "New" },
            { value: "sale", label: "Sale" },
        ],
        defaultValue: [],
    },
});

const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    columnSettings,
    rowSettings,
    getCellStyle: ({ row }) => ({ opacity: row.soldOut ? 0.5 : undefined }),
});

const createCellInput = (text: string): BlockInputApi<typeof RichTextBlock> => ({
    tipTapContent: {
        type: "doc",
        content: [{ type: "textBlock", attrs: { textBlock: "paragraph" }, content: [{ type: "text", text }] }],
    },
});

const products = TableBlock.input2State({
    columns: [
        { id: "product", size: "standard", hiddenBelow: "never" },
        { id: "price", size: "small", hiddenBelow: "tablet" },
    ],
    rows: [
        {
            id: "espresso-machine",
            highlighted: false,
            soldOut: false,
            badges: ["new"],
            cellValues: [
                { columnId: "product", value: createCellInput("Espresso machine") },
                { columnId: "price", value: createCellInput("1,299 €") },
            ],
        },
        {
            id: "coffee-grinder",
            highlighted: false,
            soldOut: true,
            badges: [],
            cellValues: [
                { columnId: "product", value: createCellInput("Coffee grinder") },
                { columnId: "price", value: createCellInput("349 €") },
            ],
        },
    ],
});

function TableBlockSettingsStory() {
    const [state, setState] = useState(products);

    return <TableBlock.AdminComponent state={state} updateState={setState} />;
}

const config: Meta<typeof TableBlockSettingsStory> = {
    component: TableBlockSettingsStory,
    title: "Debug/blocks/TableBlock/Row and column settings",
    tags: ["!autodocs"],
    parameters: {
        dataGrid: { component: DataGridPro },
    },
};

export default config;

type Story = StoryObj<typeof config>;

const getCellContentStyle = (gridCell: HTMLElement) => {
    const cellContent = gridCell.firstElementChild;
    if (!cellContent) {
        throw new Error("The grid cell has no content");
    }

    return getComputedStyle(cellContent);
};

/**
 * Change the settings in the menus of the column headers and rows:
 *
 * - The row setting "Sold out" (checkbox) dims the cells of the row with `getCellStyle`.
 * - The column setting "Hidden below" (select) and the row setting "Badges" (multi-select) only change the state, like settings that only the site uses.
 * - The table keeps the column width and the highlighting, because its settings include `columnWidthSetting` and `highlightSetting`.
 */
export const RowAndColumnSettings: Story = {
    play: async () => {
        const soldOutCell = await screen.findByRole("gridcell", { name: "Coffee grinder" }, { timeout: 5000 });
        const availableCell = screen.getByRole("gridcell", { name: "Espresso machine" });

        await expect(getCellContentStyle(soldOutCell).opacity).toBe("0.5");
        await expect(getCellContentStyle(availableCell).opacity).toBe("1");
    },
};
