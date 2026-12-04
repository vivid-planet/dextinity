import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createRteState, MockRichTextBlock } from "../__mocks__/TableBlockData.mocks";

const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock });

const createStateWithCellOfRemovedColumn = (): TableBlockState => ({
    columns: [{ id: "column-1", size: "standard", highlighted: false }],
    rows: [
        {
            id: "row-1",
            highlighted: false,
            cellValues: [
                { columnId: "column-1", value: createRteState("Price") },
                { columnId: "removed-column", value: createRteState("Orphaned") },
            ],
        },
    ],
});

describe("table block cell texts", () => {
    it.each([
        { name: "extracts the cell texts except those of removed columns", includeInvisibleContent: false, expectedTexts: ["<p>Price</p>"] },
        {
            name: "extracts the cell texts of removed columns as invisible content",
            includeInvisibleContent: true,
            expectedTexts: ["<p>Price</p>", "<p>Orphaned</p>"],
        },
    ])("$name", ({ includeInvisibleContent, expectedTexts }) => {
        expect(TableBlock.extractTextContents?.(createStateWithCellOfRemovedColumn(), { includeInvisibleContent })).toEqual(expectedTexts);
    });
});
