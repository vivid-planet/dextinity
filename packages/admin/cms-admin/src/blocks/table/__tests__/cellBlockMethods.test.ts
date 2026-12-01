import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockInterface, ReadOnlyBlockRenderInterface } from "../../types";

type TextCellState = { text: string };

const TextCellBlock: BlockInterface<TextCellState, TextCellState, TextCellState> & ReadOnlyBlockRenderInterface<TextCellState> = {
    ...createBlockSkeleton(),
    name: "TextCell",
    defaultValues: () => ({ text: "" }),
    extractTextContents: (state) => [state.text],
    translateContent: async (state, translate) => ({ ...state, text: await translate(state.text) }),
    ReadOnlyComponent: ({ state }) => state.text,
};

const TableBlock = createTableBlock({ richText: TextCellBlock });

const createTableState = (cells: TextCellState[][]): TableBlockState<TextCellState> => ({
    columns: cells[0].map((_, columnIndex) => ({ id: `column-${columnIndex + 1}`, size: "standard", highlighted: false })),
    rows: cells.map((rowCells, rowIndex) => ({
        id: `row-${rowIndex + 1}`,
        highlighted: false,
        cellValues: rowCells.map((value, columnIndex) => ({ columnId: `column-${columnIndex + 1}`, value })),
    })),
});

describe("table block with blocks in its cells", () => {
    it.each([
        { name: "extracts the texts of its cells except those without a column", includeInvisibleContent: false, expectedTexts: ["Price"] },
        {
            name: "extracts the texts of cells without a column as invisible content",
            includeInvisibleContent: true,
            expectedTexts: ["Price", "Orphaned"],
        },
    ])("$name", ({ includeInvisibleContent, expectedTexts }) => {
        const state = createTableState([[{ text: "Price" }]]);
        state.rows[0].cellValues.push({ columnId: "removed-column", value: { text: "Orphaned" } });

        expect(TableBlock.extractTextContents?.(state, { includeInvisibleContent })).toEqual(expectedTexts);
    });

    it("translates the texts of its cells", async () => {
        const state = createTableState([[{ text: "Price" }, { text: "Image" }]]);

        const translatedState = await TableBlock.translateContent?.(state, async (text) => `translated ${text}`);

        expect(translatedState?.rows[0].cellValues.map((cell) => cell.value.text)).toEqual(["translated Price", "translated Image"]);
    });
});
