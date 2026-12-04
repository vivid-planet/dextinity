import { createMock } from "@golevelup/ts-vitest";
import { ContextIdFactory, type ModuleRef } from "@nestjs/core";
import { validate } from "class-validator";
import { describe, expect, it } from "vitest";

import { transformToBlockSave } from "../block";
import { transformToPlain } from "../blocks-transformer";
import { ExternalLinkBlock } from "../externalLink/external-link.block";
import { BlockMigration } from "../migrations/BlockMigration";
import type { BlockMigrationInterface } from "../migrations/types";
import { typeSafeBlockMigrationPipe } from "../migrations/typeSafeBlockMigrationPipe";
import { ImageBlock } from "../transformToBlockSaveIndex/test/blocks/ImageBlock";
import { transformToBlockSaveIndex } from "../transformToBlockSaveIndex/transformToBlockSaveIndex";
import { createRichTextBlock } from "./createRichTextBlock";
import { createTableBlock } from "./createTableBlock";
import { columnWidthSetting, createTableSettings, type TableSettingsDeclaration, visibilitySetting } from "./createTableSettings";

class FailingMigration extends BlockMigration<(from: object) => object> implements BlockMigrationInterface {
    public readonly toVersion = 1;

    protected migrate(): object {
        throw new Error("The migration ran on new input");
    }
}

const RichTextBlock = createRichTextBlock(
    { link: ExternalLinkBlock },
    { name: "MigratedRichText", migrate: { version: 1, migrations: typeSafeBlockMigrationPipe([FailingMigration]) } },
);

const TableBlock = createTableBlock({ cellBlock: RichTextBlock }, "TableMigrationTest");

const ImageTableBlock = createTableBlock({ cellBlock: ImageBlock }, "ImageTableTest");

function createTableInputWithLink(targetUrl: string) {
    return TableBlock.blockInputFactory({
        rows: [
            {
                id: "row",
                highlighted: false,
                cellValues: [
                    {
                        columnId: "column",
                        value: {
                            draftContent: {
                                blocks: [
                                    {
                                        key: "block",
                                        text: "Link",
                                        type: "unstyled",
                                        depth: 0,
                                        inlineStyleRanges: [],
                                        entityRanges: [{ offset: 0, length: 4, key: 0 }],
                                        data: {},
                                    },
                                ],
                                entityMap: {
                                    0: { type: "LINK", mutability: "MUTABLE", data: { targetUrl, openInNewWindow: false, noFollow: false } },
                                },
                            },
                        },
                    },
                ],
            },
        ],
    });
}

describe("createTableBlock", () => {
    it("converts the input to data without running the migrations of a cell's block", () => {
        const input = TableBlock.blockInputFactory({
            rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: { draftContent: { blocks: [], entityMap: {} } } }] }],
        });

        expect(() => input.transformToBlockData()).not.toThrow();
    });

    it("rejects a cell with an invalid rich text link", async () => {
        expect(await validate(createTableInputWithLink("javascript:alert(1)"))).not.toHaveLength(0);
    });

    it("accepts a cell with a valid rich text link", async () => {
        expect(await validate(createTableInputWithLink("https://www.dextinity.com"))).toHaveLength(0);
    });

    it("indexes the dependencies of a cell's block", () => {
        const data = ImageTableBlock.blockInputFactory({
            columns: [
                { id: "first", size: "standard", highlighted: false },
                { id: "second", size: "standard", highlighted: false },
            ],
            rows: [
                {
                    id: "firstRow",
                    highlighted: false,
                    cellValues: [
                        { columnId: "first", value: { damFileId: "firstFile" } },
                        { columnId: "second", value: { damFileId: "secondFile" } },
                    ],
                },
                { id: "secondRow", highlighted: false, cellValues: [{ columnId: "first", value: { damFileId: "thirdFile" } }] },
            ],
        }).transformToBlockData();

        expect(transformToBlockSaveIndex(ImageTableBlock, data)).toContainEqual({
            blockname: "ImageBlock",
            jsonPath: "root.rows.1.cellValues.0.value",
            visible: true,
            dependencies: [{ targetEntityName: "DamFile", id: "thirdFile" }],
        });
    });

    it("indexes a cell without a column as invisible", () => {
        const data = ImageTableBlock.blockInputFactory({
            columns: [{ id: "column", size: "standard", highlighted: false }],
            rows: [
                {
                    id: "row",
                    highlighted: false,
                    cellValues: [
                        { columnId: "column", value: { damFileId: "firstFile" } },
                        { columnId: "removedColumn", value: { damFileId: "secondFile" } },
                    ],
                },
            ],
        }).transformToBlockData();

        expect(transformToBlockSaveIndex(ImageTableBlock, data)).toContainEqual(
            expect.objectContaining({ jsonPath: "root.rows.0.cellValues.1.value", visible: false }),
        );
    });

    it("uses the block passed as the deprecated `richText` option for the cells", () => {
        const DeprecatedOptionTableBlock = createTableBlock({ richText: ImageBlock }, "DeprecatedOptionTableTest");
        const data = DeprecatedOptionTableBlock.blockInputFactory({
            columns: [{ id: "column", size: "standard", highlighted: false }],
            rows: [{ id: "row", highlighted: false, cellValues: [{ columnId: "column", value: { damFileId: "file" } }] }],
        }).transformToBlockData();

        expect(transformToBlockSaveIndex(DeprecatedOptionTableBlock, data)).toContainEqual(
            expect.objectContaining({ blockname: "ImageBlock", dependencies: [{ targetEntityName: "DamFile", id: "file" }] }),
        );
    });

    it("accepts the column width and the highlighting of rows and columns in an API request", async () => {
        const input = ImageTableBlock.blockInputFactory({
            columns: [{ id: "column", size: "large", highlighted: true }],
            rows: [{ id: "row", highlighted: true, cellValues: [{ columnId: "column", value: { damFileId: "file" } }] }],
        });

        expect(await validate(input, { whitelist: true, forbidNonWhitelisted: true })).toHaveLength(0);
    });

    describe("with row and column settings", () => {
        const SettingsTableBlock = createTableBlock(
            {
                cellBlock: ImageBlock,
                rowSettings: createTableSettings({ thickBorders: { type: "checkbox", defaultValue: false } }),
                columnSettings: createTableSettings({
                    ...columnWidthSetting,
                    background: { type: "select", options: ["none", "grey"], defaultValue: "none" },
                    badges: { type: "multiSelect", options: ["new", "sale"], defaultValue: [] },
                }),
            },
            "SettingsTableTest",
        );

        const createSettingsTableInput = ({ row = {}, column = {} }: { row?: object; column?: object }) =>
            SettingsTableBlock.blockInputFactory({
                columns: [{ id: "column", size: "standard", background: "none", badges: [], ...column }],
                rows: [{ id: "row", thickBorders: false, cellValues: [{ columnId: "column", value: { damFileId: "file" } }], ...row }],
            });

        const validateLikeTheApi = (input: object) => validate(input, { whitelist: true, forbidNonWhitelisted: true });

        it("accepts declared setting values", async () => {
            const input = createSettingsTableInput({ row: { thickBorders: true }, column: { background: "grey", badges: ["new", "sale"] } });

            expect(await validateLikeTheApi(input)).toHaveLength(0);
        });

        it.each([
            { row: { thickBorders: "yes" } },
            { column: { background: "red" } },
            { column: { badges: ["new", "old"] } },
            { column: { badges: "new" } },
            { column: { highlighted: true } },
        ])("rejects the invalid setting value %j", async (settings) => {
            expect(await validateLikeTheApi(createSettingsTableInput(settings))).not.toHaveLength(0);
        });

        it("loads saved settings with the default for a missing or invalid value and without undeclared fields or removed options", () => {
            const data = SettingsTableBlock.blockDataFactory({
                columns: [{ id: "column", size: "large", highlighted: true, background: "red", badges: ["sale", "removed"] }],
                rows: [{ id: "row", highlighted: true, cellValues: [] }],
            });

            expect(JSON.parse(JSON.stringify(transformToBlockSave(data)))).toEqual({
                columns: [{ id: "column", size: "large", background: "none", badges: ["sale"] }],
                rows: [{ id: "row", thickBorders: false, cellValues: [] }],
            });
        });

        it.each<[string, TableSettingsDeclaration[string]]>([
            ["id", { type: "checkbox", defaultValue: false }],
            ["cellValues", { type: "checkbox", defaultValue: false }],
            ["highlighted", { type: "select", options: ["plain", "subtle"], defaultValue: "plain" }],
            ["visible", { type: "checkbox", defaultValue: true }],
        ])("throws for a setting under the reserved key %s", (key, setting) => {
            expect(() => createTableBlock({ cellBlock: ImageBlock, rowSettings: { [key]: setting } }, "ReservedKeyTableTest")).toThrow(key);
        });

        it.each<[string, TableSettingsDeclaration[string]]>([
            ["select", { type: "select", options: ["none", "grey"], defaultValue: "red" }],
            ["multiSelect", { type: "multiSelect", options: ["new", "sale"], defaultValue: ["old"] }],
        ])("throws for a %s setting whose default value is not one of its options", (_, setting) => {
            expect(() => createTableBlock({ cellBlock: ImageBlock, rowSettings: { background: setting } }, "InvalidDefaultTableTest")).toThrow(
                "default value",
            );
        });
    });

    describe("with the visibility setting", () => {
        const VisibilityTableBlock = createTableBlock(
            { cellBlock: ImageBlock, rowSettings: visibilitySetting, columnSettings: visibilitySetting },
            "VisibilityTableTest",
        );

        const tableWithHiddenRowAndColumn = {
            columns: [
                { id: "visibleColumn", visible: true },
                { id: "hiddenColumn", visible: false },
            ],
            rows: [
                {
                    id: "visibleRow",
                    visible: true,
                    cellValues: [
                        { columnId: "visibleColumn", value: { damFileId: "visibleFile" } },
                        { columnId: "hiddenColumn", value: { damFileId: "secretOfHiddenColumn" } },
                    ],
                },
                { id: "hiddenRow", visible: false, cellValues: [{ columnId: "visibleColumn", value: { damFileId: "secretOfHiddenRow" } }] },
            ],
        };

        const transformTableToPlain = (includeInvisibleContent: boolean) =>
            transformToPlain(
                VisibilityTableBlock.blockDataFactory(tableWithHiddenRowAndColumn),
                { includeInvisibleContent },
                createMock<ModuleRef>(),
                ContextIdFactory.create(),
            );

        it("outputs no trace of hidden rows and columns without includeInvisibleContent", async () => {
            const output = await transformTableToPlain(false);

            expect(JSON.stringify(output)).not.toMatch(/secret|hiddenRow|hiddenColumn/);
            expect(output).toEqual({
                columns: [{ id: "visibleColumn", visible: true }],
                rows: [{ id: "visibleRow", visible: true, cellValues: [{ columnId: "visibleColumn", value: { damFileId: "visibleFile" } }] }],
            });
        });

        it("outputs hidden rows and columns with includeInvisibleContent, e.g. for the preview in the admin", async () => {
            const output = JSON.stringify(await transformTableToPlain(true));

            expect(output).toContain("secretOfHiddenColumn");
            expect(output).toContain("secretOfHiddenRow");
        });

        it("indexes the cells of hidden rows and columns as invisible", () => {
            const index = transformToBlockSaveIndex(VisibilityTableBlock, VisibilityTableBlock.blockDataFactory(tableWithHiddenRowAndColumn));

            expect(index.filter((entry) => entry.blockname === "ImageBlock").map(({ jsonPath, visible }) => ({ jsonPath, visible }))).toEqual([
                { jsonPath: "root.rows.0.cellValues.0.value", visible: true },
                { jsonPath: "root.rows.0.cellValues.1.value", visible: false },
                { jsonPath: "root.rows.1.cellValues.0.value", visible: false },
            ]);
        });
    });
});
