import { cleanup, fireEvent } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../context/useBlockContext", () => ({
    useBlockContext: () => ({}),
}));

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createRteInput, createRteState, MockRichTextBlock } from "../__mocks__/TableBlockData.mocks";
import { createTableSettings } from "../createTableSettings";
import { clickButtonOfColumnAtIndex, clickButtonOfRowAtIndex, openRowOptionsAtIndex, renderTableBlock } from "./utils";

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

const createState = ({ backgroundOfFirstColumn = "none" } = {}): TableBlockState => ({
    columns: [
        { id: "first", size: "standard", highlighted: false, ...defaultColumnSettingsValues, background: backgroundOfFirstColumn },
        { id: "second", size: "standard", highlighted: false, ...defaultColumnSettingsValues },
    ],
    rows: [
        {
            id: "row",
            highlighted: false,
            thickBorders: false,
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

describe("createTableBlock with settings", () => {
    it("should load saved settings with the default for a missing or invalid value and without undeclared fields", () => {
        const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock, rowSettings, columnSettings });

        const state = TableBlock.input2State({
            columns: [{ id: "column", size: "large", highlighted: true, background: "red", badges: ["sale"], removedSetting: true }],
            rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: createRteInput("Text") }] }],
        });

        expect(state.columns[0]).toEqual({ id: "column", size: "large", highlighted: true, background: "none", badges: ["sale"] });
        expect(state.rows[0]).toEqual({ id: "row", highlighted: false, thickBorders: false, cellValues: [expect.anything()] });
    });
});
