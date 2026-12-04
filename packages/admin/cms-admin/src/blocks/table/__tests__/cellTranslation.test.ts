import { describe, expect, it } from "vitest";

import { createTableBlock, type TableBlockState } from "../../createTableBlock";
import { createRteState, getPlainTextFromState, MockRichTextBlock } from "../__mocks__/TableBlockData.mocks";

const TableBlock = createTableBlock({ cellBlock: MockRichTextBlock });

describe("table block cell translation", () => {
    it("translates the text of each cell", async () => {
        const state: TableBlockState = {
            columns: [
                { id: "column-1", size: "standard", highlighted: false },
                { id: "column-2", size: "standard", highlighted: false },
            ],
            rows: [
                {
                    id: "row-1",
                    highlighted: false,
                    cellValues: [
                        { columnId: "column-1", value: createRteState("Price") },
                        { columnId: "column-2", value: createRteState("Size") },
                    ],
                },
            ],
        };

        const germanTranslations = new Map([
            ["<p>Price</p>", "<p>Preis</p>"],
            ["<p>Size</p>", "<p>Größe</p>"],
        ]);

        const translatedState = await TableBlock.translateContent?.(state, async (html) => germanTranslations.get(html) ?? html);

        expect(translatedState?.rows[0].cellValues.map((cell) => getPlainTextFromState(cell.value))).toEqual(["Preis", "Größe"]);
    });
});
