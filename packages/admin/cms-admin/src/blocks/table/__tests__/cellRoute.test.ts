import { ApolloClient, InMemoryCache } from "@apollo/client";
import { describe, expect, it } from "vitest";

import { createTableBlock } from "../../createTableBlock";
import { createListBlock } from "../../factories/createListBlock";
import { createOneOfBlock } from "../../factories/createOneOfBlock";
import { createBlockSkeleton } from "../../helpers/createBlockSkeleton";
import { parseCellHash } from "../utils/cellRoute";

describe("cell routes in the preview", () => {
    const TextBlock = { ...createBlockSkeleton(), name: "Text", defaultValues: () => ({}) };
    const TableBlock = createTableBlock({
        cellBlock: createOneOfBlock({
            name: "Cell",
            displayName: "Cell",
            supportedBlocks: { list: createListBlock({ name: "List", block: TextBlock }) },
        }),
    });

    const previewState = TableBlock.createPreviewState(
        {
            columns: [{ id: "column-1", size: "standard", highlighted: false }],
            rows: [
                {
                    id: "row-1",
                    highlighted: false,
                    cellValues: [
                        {
                            columnId: "column-1",
                            value: {
                                attachedBlocks: [{ type: "list", props: { blocks: [{ key: "item-1", visible: true, props: {} }] } }],
                                activeType: "list",
                            },
                        },
                    ],
                },
            ],
        },
        {
            parentUrl: "/pages/page-1/blocks/table-1/blocks",
            showVisibleOnly: false,
            apiUrl: "",
            apolloClient: new ApolloClient({ cache: new InMemoryCache() }),
            damBasePath: "",
            pageTreeScope: {},
        },
    );
    const cellPreviewState: {
        adminMeta?: { route: string };
        block?: { props: { adminMeta?: { route: string }; blocks?: Array<{ adminMeta?: { route: string } }> } };
    } = previewState.rows[0].cellValues[0].value;

    it.each([
        { element: "the cell", route: cellPreviewState.adminMeta?.route },
        { element: "the active block of a one-of in the cell", route: cellPreviewState.block?.props.adminMeta?.route },
        { element: "an item of a list in the cell", route: cellPreviewState.block?.props.blocks?.[0].adminMeta?.route },
    ])("opens the cell when $element is selected in the preview", ({ route }) => {
        const { hash } = new URL(route ?? "", "https://admin.example.com");

        expect(parseCellHash(hash)).toEqual({ columnId: "column-1", rowId: "row-1" });
    });
});
