import { cleanup, fireEvent } from "test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../context/useBlockContext", () => ({
    useBlockContext: () => ({}),
}));

import type { TableBlockState } from "../../createTableBlock";
import { createRteState } from "../__mocks__/TableBlockData.mocks";
import { clickButtonOfColumnAtIndex, clickButtonOfRowAtIndex, openRowOptionsAtIndex, renderTableBlock } from "./utils";

afterEach(cleanup);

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
