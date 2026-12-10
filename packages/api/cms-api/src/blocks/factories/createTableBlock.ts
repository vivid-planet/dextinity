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
    assertValidTableSettings,
    columnWidthSetting,
    createTableSettings,
    highlightSetting,
    type TableSettingsDeclaration,
} from "./createTableSettings";
import { BlockFactoryNameOrOptions } from "./types";

type CreateTableBlockOptions = (
    | { cellBlock: Block }
    | {
          /** @deprecated Use `cellBlock` instead. */
          richText: Block;
      }
) & {
    /**
     * Declared with `createTableSettings` and stored as fields of each row. The admin must declare the same settings.
     * Defaults to `highlightSetting`.
     */
    rowSettings?: TableSettingsDeclaration;
    /**
     * Declared with `createTableSettings` and stored as fields of each column. The admin must declare the same settings.
     * Defaults to `columnWidthSetting` and `highlightSetting`.
     */
    columnSettings?: TableSettingsDeclaration;
};

const defaultColumnSettings = createTableSettings({ ...columnWidthSetting, ...highlightSetting });

const isHidden = (rowOrColumn: object): boolean => "visible" in rowOrColumn && rowOrColumn.visible === false;

export function createTableBlock(
    { rowSettings = highlightSetting, columnSettings = defaultColumnSettings, ...options }: CreateTableBlockOptions,
    nameOrOptions: BlockFactoryNameOrOptions = "Table",
): Block {
    const CellBlock = "cellBlock" in options ? options.cellBlock : options.richText;
    if (!CellBlock) {
        throw new Error("Provided 'cellBlock' is undefined. This is most likely due to a circular import");
    }
    assertValidTableSettings(rowSettings);
    assertValidTableSettings(columnSettings);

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

    // Drops the stored values of settings that the project removed
    const pickDeclaredFields = (rowsOrColumns: unknown, fieldNames: readonly string[]) =>
        Array.isArray(rowsOrColumns)
            ? rowsOrColumns.map((rowOrColumn) =>
                  rowOrColumn !== null && typeof rowOrColumn === "object"
                      ? Object.fromEntries(Object.entries(rowOrColumn).filter(([key]) => fieldNames.includes(key)))
                      : rowOrColumn,
              )
            : rowsOrColumns;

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
            if (includeInvisibleContent) {
                return { columns: this.columns, rows: this.rows };
            }

            const hiddenColumnIds = new Set(this.columns.filter(isHidden).map((column) => column.id));
            const isInVisibleColumn = ({ columnId }: { columnId: string }) => !hiddenColumnIds.has(columnId);

            return {
                columns: this.columns.filter((column) => !isHidden(column)),
                rows: this.rows.filter((row) => !isHidden(row)).map((row) => ({ ...row, cellValues: row.cellValues.filter(isInVisibleColumn) })),
            };
        }

        childBlocksInfo(): ChildBlockInfo[] {
            const existingColumnIds = new Set(this.columns.map((column) => column.id));
            const hiddenColumnIds = new Set(this.columns.filter(isHidden).map((column) => column.id));

            return this.rows.flatMap((row, rowIndex) =>
                row.cellValues.map((cellValue, cellValueIndex) => ({
                    visible: existingColumnIds.has(cellValue.columnId) && !hiddenColumnIds.has(cellValue.columnId) && !isHidden(row),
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
