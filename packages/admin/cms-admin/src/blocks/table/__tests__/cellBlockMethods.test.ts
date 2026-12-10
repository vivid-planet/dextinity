import { ApolloClient, InMemoryCache } from "@apollo/client";
import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockDependency, BlockInterface } from "../../types";
import { visibilitySetting } from "../defaultTableSettings";
import { getInsertDataFromColumnById } from "../utils/column";
import { getInsertDataFromRowById } from "../utils/row";

type ImageCellState = { text: string; damFileId?: string };

const ImageCellBlock: BlockInterface<ImageCellState, ImageCellState, ImageCellState> = {
    ...createBlockSkeleton(),
    name: "ImageCell",
    defaultValues: () => ({ text: "" }),
    isValid: (state) => state.text !== "invalid",
    extractTextContents: (state) => [state.text],
    dependencies: (state): BlockDependency[] => (state.damFileId ? [{ targetGraphqlObjectType: "DamFile", id: state.damFileId }] : []),
    replaceDependenciesInOutput: (output, replacements) => ({
        ...output,
        damFileId: replacements.find((replacement) => replacement.originalId === output.damFileId)?.replaceWithId ?? output.damFileId,
    }),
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

    it("links a dependency to the cell that holds it", () => {
        const state = createTableState([
            [{ text: "" }, { text: "", damFileId: "file-1" }],
            [{ text: "" }, { text: "" }],
        ]);

        const path = TableBlock.resolveDependencyPath(state, "rows.0.cellValues.1.value.damFileId");

        expect(path).toBe("#column-2:row-1");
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
});

describe("table block with the visibility setting", () => {
    const VisibilityTableBlock = createTableBlock({ cellBlock: ImageCellBlock, rowSettings: visibilitySetting, columnSettings: visibilitySetting });

    const stateWithHiddenRowAndColumn: TableBlockState<ImageCellState> = {
        columns: [
            { id: "visibleColumn", visible: true },
            { id: "hiddenColumn", visible: false },
        ],
        rows: [
            {
                id: "visibleRow",
                visible: true,
                cellValues: [
                    { columnId: "visibleColumn", value: { text: "Visible" } },
                    { columnId: "hiddenColumn", value: { text: "Secret of the hidden column" } },
                ],
            },
            {
                id: "hiddenRow",
                visible: false,
                cellValues: [
                    { columnId: "visibleColumn", value: { text: "Secret of the hidden row" } },
                    { columnId: "hiddenColumn", value: { text: "Secret of the hidden row and column" } },
                ],
            },
        ],
    };

    it("leaves hidden rows and columns out of the preview of the visible content", () => {
        const previewState = VisibilityTableBlock.createPreviewState(stateWithHiddenRowAndColumn, {
            parentUrl: "/table",
            showVisibleOnly: true,
            apiUrl: "",
            apolloClient: new ApolloClient({ cache: new InMemoryCache() }),
            damBasePath: "",
            pageTreeScope: {},
        });

        expect(previewState).toMatchObject({
            columns: [{ id: "visibleColumn" }],
            rows: [{ id: "visibleRow", cellValues: [{ columnId: "visibleColumn", value: { text: "Visible" } }] }],
        });
    });

    it("extracts only the texts of visible rows and columns", () => {
        expect(VisibilityTableBlock.extractTextContents?.(stateWithHiddenRowAndColumn, { includeInvisibleContent: false })).toEqual(["Visible"]);
    });

    it.each([
        { copiedItem: "row", copy: () => getInsertDataFromRowById(stateWithHiddenRowAndColumn, "visibleRow", ImageCellBlock) },
        { copiedItem: "column", copy: () => getInsertDataFromColumnById(stateWithHiddenRowAndColumn, "visibleColumn", ImageCellBlock) },
    ])("copies a $copiedItem with empty cells for hidden content, which the paste could put into visible cells", ({ copy }) => {
        expect(copy()?.cellValues).toEqual([{ text: "Visible" }, { text: "" }]);
    });
});
