import { describe, expect, it } from "vitest";

import { createTableBlock } from "../../createTableBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";

describe("createTableBlock", () => {
    it("uses the block passed as the deprecated `richText` option for the cells", () => {
        const CellBlock = { ...createBlockSkeleton(), name: "Cell", defaultValues: () => ({ text: "Cell default" }) };
        const TableBlock = createTableBlock({ richText: CellBlock });

        expect(TableBlock.defaultValues().rows[0].cellValues[0].value).toEqual({ text: "Cell default" });
    });
});
