import { plainToInstance, Transform, Type } from "class-transformer";
import { IsArray, IsString, ValidateNested } from "class-validator";

import {
    Block,
    BlockContext,
    BlockData,
    BlockDataInterface,
    BlockInput,
    BlockInputInterface,
    blockInputToData,
    ChildBlockInfo,
    createBlock,
    TraversableTransformBlockResponse,
} from "../block";
import { ChildBlock } from "../decorators/child-block";
import { ChildBlockInput } from "../decorators/child-block-input";
import { BlockField } from "../decorators/field";
import {
    addTableSettingFields,
    assertNoReservedTableSettingKeys,
    assertVisibleKeyIsVisibilitySetting,
    columnWidthSetting,
    createTableSettings,
    getKeyOfTableSetting,
    highlightSetting,
    pickTableFields,
    type TableSettingsDeclaration,
    visibilitySetting,
} from "./createTableSettings";
import { BlockFactoryNameOrOptions } from "./types";

type CreateTableBlockOptions = (
    | {
          cellBlock: Block;
          richText?: never;
      }
    | {
          /** @deprecated Use `cellBlock` instead. */
          richText: Block;
          cellBlock?: never;
      }
) & {
    /**
     * Declared with `createTableSettings`. Stored as fields of each row.
     * Defaults to `highlightSetting`.
     */
    rowSettings?: TableSettingsDeclaration;
    /**
     * Declared with `createTableSettings`. Stored as fields of each column.
     * Defaults to `columnWidthSetting` and `highlightSetting`.
     */
    columnSettings?: TableSettingsDeclaration;
};

const defaultColumnSettings = createTableSettings({ ...columnWidthSetting, ...highlightSetting });

const isHiddenByVisibilitySetting = (rowOrColumn: object, visibilityKey: string | undefined): boolean =>
    visibilityKey !== undefined && Reflect.get(rowOrColumn, visibilityKey) === false;

export function createTableBlock(
    { rowSettings = highlightSetting, columnSettings = defaultColumnSettings, ...options }: CreateTableBlockOptions,
    nameOrOptions: BlockFactoryNameOrOptions = "Table",
): Block {
    const CellBlock = options.cellBlock ?? options.richText;
    assertNoReservedTableSettingKeys(rowSettings);
    assertNoReservedTableSettingKeys(columnSettings);
    assertVisibleKeyIsVisibilitySetting(rowSettings);
    assertVisibleKeyIsVisibilitySetting(columnSettings);
    const rowVisibilityKey = getKeyOfTableSetting(rowSettings, visibilitySetting.visible);
    const columnVisibilityKey = getKeyOfTableSetting(columnSettings, visibilitySetting.visible);
    const hasVisibilitySetting = rowVisibilityKey !== undefined || columnVisibilityKey !== undefined;

    class TableBlockColumnData extends BlockData {
        @BlockField()
        id: string;
    }

    class TableBlockColumnInput extends BlockInput {
        @BlockField()
        @IsString()
        id: string;

        transformToBlockData(): TableBlockColumnData {
            return blockInputToData(TableBlockColumnData, this);
        }
    }

    addTableSettingFields({ settings: columnSettings, dataClass: TableBlockColumnData, inputClass: TableBlockColumnInput });
    const columnFieldNames = ["id", ...Object.keys(columnSettings)];

    class TableBlockRowColumnValueData extends BlockData {
        @BlockField()
        columnId: string;

        @ChildBlock(CellBlock)
        value: BlockDataInterface;
    }

    class TableBlockRowColumnValueInput extends BlockInput {
        @BlockField()
        @IsString()
        columnId: string;

        @ChildBlockInput(CellBlock)
        value: BlockInputInterface;

        transformToBlockData(): TableBlockRowColumnValueData {
            return blockInputToData(TableBlockRowColumnValueData, this);
        }
    }

    class TableBlockRowData extends BlockData {
        @BlockField()
        id: string;

        @BlockField(TableBlockRowColumnValueData)
        @Type(() => TableBlockRowColumnValueData)
        cellValues: TableBlockRowColumnValueData[] = [];
    }

    class TableBlockRowInput extends BlockInput {
        @BlockField()
        @IsString()
        id: string;

        @BlockField(TableBlockRowColumnValueInput)
        @ValidateNested({ each: true })
        @Type(() => TableBlockRowColumnValueInput)
        cellValues: TableBlockRowColumnValueInput[] = [];

        transformToBlockData(): TableBlockRowData {
            return plainToInstance(TableBlockRowData, {
                ...this,
                cellValues: this.cellValues.map((cellValue) => cellValue.transformToBlockData()),
            });
        }
    }

    addTableSettingFields({ settings: rowSettings, dataClass: TableBlockRowData, inputClass: TableBlockRowInput });
    const rowFieldNames = ["id", "cellValues", ...Object.keys(rowSettings)];

    // A cell of a hidden column stays hidden when a visible column has the same id
    const createIsCellInVisibleColumn = (columns: TableBlockColumnData[]) => {
        const visibleColumnIds = new Set<string>();
        const hiddenColumnIds = new Set<string>();

        for (const column of columns) {
            if (isHiddenByVisibilitySetting(column, columnVisibilityKey)) {
                hiddenColumnIds.add(column.id);
            } else {
                visibleColumnIds.add(column.id);
            }
        }

        return (cellValue: TableBlockRowColumnValueData) => visibleColumnIds.has(cellValue.columnId) && !hiddenColumnIds.has(cellValue.columnId);
    };

    const pickDeclaredFields = (value: unknown, fieldNames: string[]) =>
        Array.isArray(value) ? value.map((item) => pickTableFields(item, fieldNames)) : value;

    class TableBlockData extends BlockData {
        @BlockField(TableBlockColumnData)
        @Transform(({ value }) => pickDeclaredFields(value, columnFieldNames), { toClassOnly: true })
        @Type(() => TableBlockColumnData)
        columns: TableBlockColumnData[] = [];

        @BlockField(TableBlockRowData)
        @Transform(({ value }) => pickDeclaredFields(value, rowFieldNames), { toClassOnly: true })
        @Type(() => TableBlockRowData)
        rows: TableBlockRowData[] = [];

        async transformToPlain({ includeInvisibleContent }: BlockContext): Promise<TraversableTransformBlockResponse> {
            if (includeInvisibleContent || !hasVisibilitySetting) {
                return { columns: this.columns, rows: this.rows };
            }

            const isCellInVisibleColumn = createIsCellInVisibleColumn(this.columns);

            return {
                columns: this.columns.filter((column) => !isHiddenByVisibilitySetting(column, columnVisibilityKey)),
                rows: this.rows
                    .filter((row) => !isHiddenByVisibilitySetting(row, rowVisibilityKey))
                    .map((row) => ({ ...row, cellValues: row.cellValues.filter(isCellInVisibleColumn) })),
            };
        }

        childBlocksInfo(): ChildBlockInfo[] {
            const isCellInVisibleColumn = createIsCellInVisibleColumn(this.columns);

            return this.rows.flatMap((row, rowIndex) =>
                row.cellValues.map((cellValue, cellValueIndex) => ({
                    visible: isCellInVisibleColumn(cellValue) && !isHiddenByVisibilitySetting(row, rowVisibilityKey),
                    relJsonPath: ["rows", rowIndex, "cellValues", cellValueIndex, "value"],
                    block: cellValue.value,
                    name: CellBlock.name,
                })),
            );
        }
    }

    class TableBlockInput extends BlockInput {
        @BlockField(TableBlockColumnInput)
        @IsArray()
        @ValidateNested({ each: true })
        @Type(() => TableBlockColumnInput)
        columns: TableBlockColumnInput[] = [];

        @BlockField(TableBlockRowInput)
        @IsArray()
        @ValidateNested({ each: true })
        @Type(() => TableBlockRowInput)
        rows: TableBlockRowInput[] = [];

        transformToBlockData(): TableBlockData {
            return plainToInstance(TableBlockData, {
                ...this,
                columns: this.columns.map((column) => column.transformToBlockData()),
                rows: this.rows.map((row) => row.transformToBlockData()),
            });
        }
    }

    return createBlock(TableBlockData, TableBlockInput, nameOrOptions);
}
