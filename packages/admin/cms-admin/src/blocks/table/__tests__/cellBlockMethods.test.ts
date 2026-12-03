import { ApolloClient, InMemoryCache } from "@apollo/client";
import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockDependency, BlockInterface } from "../../types";
import { createTableSettings } from "../createTableSettings";
import { visibilitySetting } from "../defaultTableSettings";
import { getInsertDataFromColumnById } from "../utils/column";
import { getInsertDataFromRowById } from "../utils/row";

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

describe("table block with the visibility setting", () => {
    const VisibilityTableBlock = createTableBlock({ cellBlock: ImageCellBlock, rowSettings: visibilitySetting, columnSettings: visibilitySetting });

    const stateWithHiddenContent: TableBlockState<ImageCellState> = {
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
            { id: "hiddenRow", visible: false, cellValues: [{ columnId: "visibleColumn", value: { text: "Secret of the hidden row" } }] },
        ],
    };

    it("leaves hidden rows and columns out of the preview of the visible content", () => {
        const previewState = VisibilityTableBlock.createPreviewState(stateWithHiddenContent, {
            parentUrl: "/table",
            showVisibleOnly: true,
            apiUrl: "",
            apolloClient: new ApolloClient({ cache: new InMemoryCache() }),
            damBasePath: "",
            pageTreeScope: {},
        });

        expect(JSON.stringify(previewState)).not.toMatch(/secret|hiddenRow|hiddenColumn/i);
        expect(previewState.rows.flatMap((row) => row.cellValues.map((cell) => cell.value.text))).toEqual(["Visible"]);
    });

    it.each([
        { name: "extracts only the texts of visible rows and columns", includeInvisibleContent: false, expectedTexts: ["Visible"] },
        {
            name: "extracts the texts of hidden rows and columns as invisible content",
            includeInvisibleContent: true,
            expectedTexts: ["Visible", "Secret of the hidden column", "Secret of the hidden row"],
        },
    ])("$name", ({ includeInvisibleContent, expectedTexts }) => {
        expect(VisibilityTableBlock.extractTextContents?.(stateWithHiddenContent, { includeInvisibleContent })).toEqual(expectedTexts);
    });

    it("recognizes the visibility setting by its declaration, not by its key", () => {
        const TableBlockWithOtherKey = createTableBlock({
            cellBlock: ImageCellBlock,
            rowSettings: createTableSettings({ isShown: visibilitySetting.visible, visible: { type: "checkbox", label: "Own", defaultValue: true } }),
        });
        const state: TableBlockState<ImageCellState> = {
            columns: [{ id: "column", size: "standard", highlighted: false }],
            rows: [
                { id: "hiddenRow", isShown: false, visible: true, cellValues: [{ columnId: "column", value: { text: "Secret of the hidden row" } }] },
                { id: "visibleRow", isShown: true, visible: false, cellValues: [{ columnId: "column", value: { text: "Visible" } }] },
            ],
        };

        expect(TableBlockWithOtherKey.extractTextContents?.(state, { includeInvisibleContent: false })).toEqual(["Visible"]);
    });

    it("does not extract the texts of a hidden column when a visible column has the same id", () => {
        const state: TableBlockState<ImageCellState> = {
            columns: [
                { id: "sharedId", visible: true },
                { id: "sharedId", visible: false },
            ],
            rows: [{ id: "row", visible: true, cellValues: [{ columnId: "sharedId", value: { text: "Secret of the hidden column" } }] }],
        };

        expect(VisibilityTableBlock.extractTextContents?.(state, { includeInvisibleContent: false })).toEqual([]);
    });

    it.each([
        { name: "row", copy: () => getInsertDataFromRowById(stateWithHiddenContent, "visibleRow", tableConfig) },
        { name: "column", copy: () => getInsertDataFromColumnById(stateWithHiddenContent, "visibleColumn", tableConfig) },
    ])("copies a $name without the cells of hidden content, which the paste could put into visible cells", ({ copy }) => {
        expect(JSON.stringify(copy())).not.toMatch(/secret/i);
    });
});

const tableConfig = { CellBlock: ImageCellBlock, rowSettings: visibilitySetting, columnSettings: visibilitySetting };
