import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockDependency, BlockInterface } from "../../types";

type ImageCellState = { text: string; damFileId?: string };

const ImageCellBlock: BlockInterface<ImageCellState, ImageCellState, ImageCellState> = {
    ...createBlockSkeleton(),
    name: "ImageCell",
    defaultValues: () => ({ text: "" }),
    isValid: (state) => state.text !== "invalid",
    dependencies: (state): BlockDependency[] => (state.damFileId ? [{ targetGraphqlObjectType: "DamFile", id: state.damFileId }] : []),
    replaceDependenciesInOutput: (output, replacements) => ({
        ...output,
        damFileId: replacements.find((replacement) => replacement.originalId === output.damFileId)?.replaceWithId ?? output.damFileId,
    }),
    resolveDependencyPath: (state, jsonPath) => `image/${jsonPath}`,
    extractTextContents: (state) => [state.text],
    translateContent: async (state, translate) => ({ ...state, text: await translate(state.text) }),
};

const TableBlock = createTableBlock({ cellBlock: ImageCellBlock });

const createTableState = (cells: ImageCellState[][]): TableBlockState<ImageCellState> => ({
    columns: cells[0].map((_, columnIndex) => ({ id: `column-${columnIndex + 1}`, size: "standard", highlighted: false })),
    rows: cells.map((rowCells, rowIndex) => ({
        id: `row-${rowIndex + 1}`,
        highlighted: false,
        cellValues: rowCells.map((value, columnIndex) => ({ columnId: `column-${columnIndex + 1}`, value })),
    })),
});

describe("table block with blocks in its cells", () => {
    it("reports the dependencies of its cells", () => {
        const state = createTableState([
            [{ text: "", damFileId: "file-1" }, { text: "" }],
            [
                { text: "", damFileId: "file-2" },
                { text: "", damFileId: "file-1" },
            ],
        ]);

        expect(TableBlock.dependencies?.(state)).toEqual([
            { targetGraphqlObjectType: "DamFile", id: "file-1" },
            { targetGraphqlObjectType: "DamFile", id: "file-2" },
        ]);
    });

    it("replaces the dependencies in the output of its cells", () => {
        const output = TableBlock.state2Output(createTableState([[{ text: "", damFileId: "file-1" }, { text: "" }]]));

        const replacedOutput = TableBlock.replaceDependenciesInOutput(output, [
            { type: "DamFile", originalId: "file-1", replaceWithId: "copied-file-1" },
        ]);

        expect(replacedOutput.rows[0].cellValues.map((cell) => cell.value)).toEqual([{ text: "", damFileId: "copied-file-1" }, { text: "" }]);
    });

    it("opens the cell that holds a dependency", () => {
        const state = createTableState([
            [{ text: "" }, { text: "" }],
            [{ text: "" }, { text: "", damFileId: "file-1" }],
        ]);

        const path = TableBlock.resolveDependencyPath(state, "rows.1.cellValues.1.value.damFileId");

        expect(path).toBe("#column-2:row-2/image/damFileId");
    });

    it("is invalid when one of its cells is invalid", async () => {
        const state = createTableState([[{ text: "valid" }, { text: "invalid" }]]);

        expect(await TableBlock.isValid(state)).toBe(false);
    });

    it("is valid when only a cell without a column is invalid", async () => {
        const state = createTableState([[{ text: "valid" }]]);
        state.rows[0].cellValues.push({ columnId: "removed-column", value: { text: "invalid" } });

        expect(await TableBlock.isValid(state)).toBe(true);
    });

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
