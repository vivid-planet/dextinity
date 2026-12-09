import { userEvent } from "@testing-library/user-event";
import { cleanup, fireEvent, waitFor } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../context/useBlockContext", () => ({
    useBlockContext: () => ({}),
}));

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createRteInput, createRteState, MockRichTextBlock } from "../__mocks__/TableBlockData.mocks";
import { createTableSettings, type TableSettingsDeclaration } from "../createTableSettings";
import { visibilitySetting } from "../defaultTableSettings";
import {
    clickButtonOfColumnAtIndex,
    clickButtonOfRowAtIndex,
    openColumnOptionsAtIndex,
    openRowOptionsAtIndex,
    renderTableBlock,
    waitForClipboardToHaveValue,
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
});

const rowSettings = createTableSettings({
    thickBorders: { type: "checkbox", label: "Thick borders", defaultValue: false },
});

describe("TableBlock: Row and column settings", () => {
    const createState = (): TableBlockState => ({
        columns: [{ id: "column", background: "none" }],
        rows: [{ id: "row", thickBorders: false, cellValues: [{ columnId: "column", value: createRteState("Text") }] }],
    });

    const renderTableWithSettings = () => renderTableBlock(createState(), undefined, { rowSettings, columnSettings });

    it("should toggle a checkbox setting of a row", () => {
        const rendered = renderTableWithSettings();

        openRowOptionsAtIndex(rendered, 0);
        fireEvent.click(rendered.getByRole("menuitemcheckbox", { name: /thick borders/i }));

        expect(rendered.getState().rows[0].thickBorders).toBe(true);
    });

    it("should style the cells of a row by its settings with getCellStyle", async () => {
        const state: TableBlockState = {
            columns: [{ id: "column", background: "none" }],
            rows: [
                { id: "rowWithThickBorders", thickBorders: true, cellValues: [{ columnId: "column", value: createRteState("Thick") }] },
                { id: "rowWithoutThickBorders", thickBorders: false, cellValues: [{ columnId: "column", value: createRteState("Thin") }] },
            ],
        };
        const rendered = renderTableBlock(state, undefined, {
            rowSettings,
            columnSettings,
            getCellStyle: ({ row }) => ({ opacity: row.thickBorders === true ? 0.5 : undefined }),
        });

        const getOpacityOfCellContent = (name: string) => {
            const cellContent = rendered.getByRole("gridcell", { name }).firstElementChild;
            return cellContent && getComputedStyle(cellContent).opacity;
        };

        await waitFor(() => expect(getOpacityOfCellContent("Thick")).toBe("0.5"));
        expect(getOpacityOfCellContent("Thin")).not.toBe("0.5");
    });

    it("should paste a row copied from a table with other settings with the default values of this table's settings", async () => {
        userEvent.setup();
        const rendered = renderTableWithSettings();
        const rowOfTableWithDefaultSettings = { highlighted: true, cellValues: [MockRichTextBlock.state2Output(createRteState("Pasted"))] };

        await navigator.clipboard.writeText(JSON.stringify(rowOfTableWithDefaultSettings));
        await waitForClipboardToHaveValue();
        clickButtonOfRowAtIndex(rendered, 0, /paste/i);

        await waitFor(() => expect(rendered.getState().rows).toHaveLength(2));
        expect(rendered.getState().rows[1]).toEqual({ id: expect.any(String), thickBorders: false, cellValues: [expect.anything()] });
    });
});

describe("createTableBlock with settings", () => {
    it("should load saved settings with the default for a missing or invalid value and without undeclared fields", () => {
        const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock, rowSettings, columnSettings });

        const state = TableBlock.input2State({
            columns: [{ id: "column", size: "large", highlighted: true, background: "red" }],
            rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: createRteInput("Text") }] }],
        });

        expect(state.columns[0]).toEqual({ id: "column", background: "none" });
        expect(state.rows[0]).toEqual({ id: "row", thickBorders: false, cellValues: [expect.anything()] });
    });

    it.each<[string, TableSettingsDeclaration[string]]>([
        ["id", { type: "checkbox", label: "Id", defaultValue: false }],
        ["visible", { type: "checkbox", label: "Published", defaultValue: true }],
    ])("should throw for a setting under the reserved key %s", (key, setting) => {
        expect(() => createTableBlock({ cellBlock: MockRichTextBlock, rowSettings: { [key]: setting } })).toThrow(key);
    });

    it("should throw for a select setting whose default value is not one of its options", () => {
        const rowSettings: TableSettingsDeclaration = {
            background: { type: "select", label: "Background", options: [{ value: "none", label: "None" }], defaultValue: "grey" },
        };

        expect(() => createTableBlock({ cellBlock: MockRichTextBlock, rowSettings })).toThrow("default value");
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
        fireEvent.click(rendered.getByRole("menuitemradio", { name: /^large$/i }));

        expect(rendered.getState().columns[0].size).toBe("large");
    });

    it("should highlight a row and then offer to remove the highlighting", () => {
        const rendered = renderTableBlock(createDefaultState());

        clickButtonOfRowAtIndex(rendered, 0, /highlight row/i);
        openRowOptionsAtIndex(rendered, 0);

        expect(rendered.getState().rows[0].highlighted).toBe(true);
        expect(rendered.queryByRole("menuitem", { name: /remove highlighting/i })).not.toBeNull();
    });
});

describe("TableBlock: Visibility setting", () => {
    const createVisibleState = (): TableBlockState => ({
        columns: [{ id: "column", visible: true }],
        rows: [{ id: "row", visible: true, cellValues: [{ columnId: "column", value: createRteState("Text") }] }],
    });

    it.each([
        { target: "row", openOptions: openRowOptionsAtIndex, getVisible: (state: TableBlockState) => state.rows[0].visible },
        { target: "column", openOptions: openColumnOptionsAtIndex, getVisible: (state: TableBlockState) => state.columns[0].visible },
    ])("should hide a $target and mark it as hidden", ({ target, openOptions, getVisible }) => {
        const rendered = renderTableBlock(createVisibleState(), undefined, { rowSettings: visibilitySetting, columnSettings: visibilitySetting });

        openOptions(rendered, 0);
        fireEvent.click(rendered.getByRole("menuitem", { name: new RegExp(`hide ${target}`, "i") }));

        expect(getVisible(rendered.getState())).toBe(false);
        expect(rendered.queryByRole("img", { name: /hidden/i })).not.toBeNull();
    });
});
