import { describe, expect, it } from "vitest";

import type { BlockContext } from "../../context/BlockContext";
import { createTableBlock } from "../../createTableBlock";
import { createOneOfBlock } from "../../factories/createOneOfBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import type { BlockPreviewContext } from "../../types";
import { parseCellHash } from "../utils/cellRoute";

describe("cell routes in the preview", () => {
    const TextBlock = { ...createBlockSkeleton(), name: "Text", defaultValues: () => ({}) };
    const TableBlock = createTableBlock({
        cellBlock: createOneOfBlock({ name: "Cell", displayName: "Cell", supportedBlocks: { text: TextBlock } }),
    });

    const previewState = TableBlock.createPreviewState(
        {
            columns: [{ id: "column-1", size: "standard", highlighted: false }],
            rows: [
                {
                    id: "row-1",
                    highlighted: false,
                    cellValues: [{ columnId: "column-1", value: { attachedBlocks: [{ type: "text", props: {} }], activeType: "text" } }],
                },
            ],
        },
        { parentUrl: "/pages/page-1/blocks/table-1/blocks", showVisibleOnly: false } as BlockPreviewContext & BlockContext,
    );
    const cellPreviewState: { adminMeta?: { route: string }; block?: { props: { adminMeta?: { route: string } } } } =
        previewState.rows[0].cellValues[0].value;

    it.each([
        { element: "the cell", route: cellPreviewState.adminMeta?.route },
        { element: "the active block of a one-of in the cell", route: cellPreviewState.block?.props.adminMeta?.route },
    ])("opens the cell when $element is selected in the preview", ({ route }) => {
        const { hash } = new URL(route ?? "", "https://admin.example.com");

        expect(parseCellHash(hash)).toEqual({ columnId: "column-1", rowId: "row-1" });
    });
});
