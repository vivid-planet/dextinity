import { cleanup, fireEvent, type RenderResult, within } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../context/useBlockContext", () => ({
    useBlockContext: () => ({}),
}));

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createRteInput, createRteState, MockRichTextBlock } from "../__mocks__/TableBlockData.mocks";
import { createTableSettings } from "../createTableSettings";
import { highlightSetting, visibilitySetting } from "../defaultTableSettings";
import {
    clickButtonOfColumnAtIndex,
    clickButtonOfRowAtIndex,
    getCellsExcludingTheDragHandleAndActionsCells,
    openColumnOptionsAtIndex,
    openRowOptionsAtIndex,
    renderTableBlock,
} from "./utils";

afterEach(cleanup);

const columnSettings = createTableSettings({
    background: {
        type: "select",
        label: "Background",
        options: [
            { value: "none", label: "None" },
            { value: "grey", label: "Grey" },
        ],
        defaultValue: "none",
    },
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

const rowSettings = createTableSettings({
    thickBorders: { type: "checkbox", label: "Thick borders", defaultValue: false },
});

const defaultColumnSettingsValues = { background: "none", badges: [] };

const createState = ({ backgroundOfFirstColumn = "none", isRowHighlighted = false, hasRowThickBorders = false } = {}): TableBlockState => ({
    columns: [
        { id: "first", ...defaultColumnSettingsValues, background: backgroundOfFirstColumn },
        { id: "second", ...defaultColumnSettingsValues },
    ],
    rows: [
        {
            id: "row",
            highlighted: isRowHighlighted,
            thickBorders: hasRowThickBorders,
            cellValues: [
                { columnId: "first", value: createRteState("First") },
                { columnId: "second", value: createRteState("Second") },
            ],
        },
    ],
});

const renderTableWithSettings = (state = createState()) => renderTableBlock(state, undefined, { rowSettings, columnSettings });

const toggleBadgeOfFirstColumn = (rendered: ReturnType<typeof renderTableBlock>, badge: RegExp) => {
    clickButtonOfColumnAtIndex(rendered, 0, /badges/i);
    fireEvent.click(rendered.getByRole("menuitemcheckbox", { name: badge }));
};

describe("TableBlock: Row and column settings", () => {
    it("should set a select setting of a column", () => {
        const rendered = renderTableWithSettings();

        clickButtonOfColumnAtIndex(rendered, 0, /background/i);
        fireEvent.click(rendered.getByRole("menuitem", { name: /grey/i }));

        expect(rendered.getState().columns[0].background).toBe("grey");
    });

    it("should toggle the options of a multi-select setting", () => {
        const rendered = renderTableWithSettings();

        toggleBadgeOfFirstColumn(rendered, /new/i);
        toggleBadgeOfFirstColumn(rendered, /sale/i);
        toggleBadgeOfFirstColumn(rendered, /new/i);

        expect(rendered.getState().columns[0].badges).toEqual(["sale"]);
    });

    it("should toggle a checkbox setting of a row", () => {
        const rendered = renderTableWithSettings();

        openRowOptionsAtIndex(rendered, 0);
        fireEvent.click(rendered.getByRole("menuitemcheckbox", { name: /thick borders/i }));

        expect(rendered.getState().rows[0].thickBorders).toBe(true);
    });

    it("should give new rows and columns the default settings", () => {
        const rendered = renderTableWithSettings(createState({ backgroundOfFirstColumn: "grey" }));

        clickButtonOfColumnAtIndex(rendered, 0, /insert column right/i);
        clickButtonOfRowAtIndex(rendered, 0, /add row below/i);

        const { columns, rows } = rendered.getState();
        expect(columns[1]).toMatchObject(defaultColumnSettingsValues);
        expect(rows[1]).toMatchObject({ thickBorders: false });
    });

    it("should keep the settings of a duplicated column", () => {
        const rendered = renderTableWithSettings(createState({ backgroundOfFirstColumn: "grey" }));

        clickButtonOfColumnAtIndex(rendered, 0, /duplicate/i);

        expect(rendered.getState().columns[1].background).toBe("grey");
    });
});

describe("TableBlock: Cell style", () => {
    const getCellValueStyles = (rendered: RenderResult) => {
        const [row] = within(rendered.getByRole("rowgroup")).getAllByRole("row");
        return getCellsExcludingTheDragHandleAndActionsCells(row).map((cell) => getComputedStyle(cell.firstElementChild as Element));
    };

    it("should style each cell with getCellStyle from the settings of its row and column", () => {
        const rendered = renderTableBlock(createState({ backgroundOfFirstColumn: "grey", hasRowThickBorders: true }), undefined, {
            rowSettings,
            columnSettings,
            getCellStyle: ({ rowSettings, columnSettings }) => ({
                color: columnSettings.background === "grey" ? "rgb(255, 0, 0)" : undefined,
                fontWeight: rowSettings.thickBorders ? 700 : undefined,
            }),
        });

        const [firstCellStyle, secondCellStyle] = getCellValueStyles(rendered);
        expect(firstCellStyle.color).toBe("rgb(255, 0, 0)");
        expect(firstCellStyle.fontWeight).toBe("700");
        expect(secondCellStyle.color).not.toBe("rgb(255, 0, 0)");
        expect(secondCellStyle.fontWeight).toBe("700");
    });

    it("should keep the background of a highlighted row under the style of getCellStyle", () => {
        const greyFiftyOfTheDefaultTheme = "rgb(250, 250, 250)";

        const rendered = renderTableBlock(createState({ isRowHighlighted: true }), undefined, {
            rowSettings: { ...highlightSetting, ...rowSettings },
            columnSettings,
            getCellStyle: () => ({ borderLeft: "2px solid rgb(0, 0, 0)" }),
        });

        const [firstCellStyle] = getCellValueStyles(rendered);
        expect(firstCellStyle.backgroundColor).toBe(greyFiftyOfTheDefaultTheme);
        expect(firstCellStyle.borderLeft).toBe("2px solid rgb(0, 0, 0)");
    });
});

describe("createTableBlock with settings", () => {
    it("should load saved settings with the default for a missing or invalid value and without undeclared fields", () => {
        const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock, rowSettings, columnSettings });

        const state = TableBlock.input2State({
            columns: [{ id: "column", size: "large", highlighted: true, background: "red", badges: ["sale"], removedSetting: true }],
            rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: createRteInput("Text") }] }],
        });

        expect(state.columns[0]).toEqual({ id: "column", background: "none", badges: ["sale"] });
        expect(state.rows[0]).toEqual({ id: "row", thickBorders: false, cellValues: [expect.anything()] });
    });

    it("should keep the column width and highlighting of a table without own settings", () => {
        const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock });

        const state = TableBlock.input2State({
            columns: [{ id: "column", size: "large", highlighted: true }],
            rows: [{ id: "row", highlighted: true, cellValues: [{ columnId: "column", value: createRteInput("Text") }] }],
        });

        expect(state.columns[0]).toEqual({ id: "column", size: "large", highlighted: true });
        expect(state.rows[0]).toMatchObject({ id: "row", highlighted: true });
    });
});

describe("TableBlock: Default settings", () => {
    const createDefaultState = (): TableBlockState => ({
        columns: [{ id: "column", size: "standard", highlighted: false }],
        rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: createRteState("Text") }] }],
    });

    it("should set the column width", () => {
        const rendered = renderTableBlock(createDefaultState());

        clickButtonOfColumnAtIndex(rendered, 0, /column width/i);
        fireEvent.click(rendered.getByRole("menuitem", { name: /^large$/i }));

        expect(rendered.getState().columns[0].size).toBe("large");
    });

    it("should highlight a row and then offer to remove the highlighting", () => {
        const rendered = renderTableBlock(createDefaultState());

        clickButtonOfRowAtIndex(rendered, 0, /highlight row/i);
        openRowOptionsAtIndex(rendered, 0);

        expect(rendered.getState().rows[0].highlighted).toBe(true);
        expect(rendered.queryByRole("menuitem", { name: /remove highlighting/i })).not.toBeNull();
    });

    it("should not offer the highlighting when the row settings leave it out", () => {
        const rendered = renderTableBlock(createDefaultState(), undefined, { rowSettings });

        openRowOptionsAtIndex(rendered, 0);

        expect(rendered.queryByRole("menuitem", { name: /highlight row/i })).toBeNull();
    });
});

describe("TableBlock: Visibility setting", () => {
    const createVisibleState = (): TableBlockState => ({
        columns: [{ id: "column", visible: true }],
        rows: [{ id: "row", visible: true, cellValues: [{ columnId: "column", value: createRteState("Text") }] }],
    });

    it.each([
        { hiddenItem: "row", openOptions: openRowOptionsAtIndex, getVisibility: (state: TableBlockState) => state.rows[0].visible },
        { hiddenItem: "column", openOptions: openColumnOptionsAtIndex, getVisibility: (state: TableBlockState) => state.columns[0].visible },
    ])("should hide a $hiddenItem, mark it as hidden and then offer to show it", ({ hiddenItem, openOptions, getVisibility }) => {
        const rendered = renderTableBlock(createVisibleState(), undefined, { rowSettings: visibilitySetting, columnSettings: visibilitySetting });

        openOptions(rendered, 0);
        fireEvent.click(rendered.getByRole("menuitem", { name: new RegExp(`hide ${hiddenItem}`, "i") }));

        expect(getVisibility(rendered.getState())).toBe(false);
        expect(rendered.queryByRole("img", { name: new RegExp(`hidden ${hiddenItem}`, "i") })).not.toBeNull();

        openOptions(rendered, 0);
        expect(rendered.queryByRole("menuitem", { name: new RegExp(`show ${hiddenItem}`, "i") })).not.toBeNull();
    });
});
