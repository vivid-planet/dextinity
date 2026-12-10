import { v4 as uuid } from "uuid";
import { z } from "zod";

import type { TableBlockRowState, TableBlockState } from "../../createTableBlock";
import type { BlockInterface } from "../../types";
import { getTableSettingsValues, type TableSettingsValuesRecord } from "../createTableSettings";
import { isHidden } from "../defaultTableSettings";
import type { TableBlockConfig } from "../TableBlockContext";
import { cellValueSchema } from "./cellValueSchema";
import { getNewColumn } from "./column";

// Keeps the settings, which get their default value when they are invalid in the table the row is pasted into
export const rowInsertSchema = z.looseObject({
    cellValues: z.array(cellValueSchema),
});

export type RowInsertData = TableSettingsValuesRecord & {
    cellValues: unknown[];
};

export const insertRowDataAtIndex = (
    state: TableBlockState,
    insertData: RowInsertData,
    index: number,
    { CellBlock, rowSettings, columnSettings }: TableBlockConfig,
    newRowId: string = uuid(),
): TableBlockState => {
    const updatedColumns = [...state.columns];
    const newColumnIds: string[] = [];

    const cellValuesToInsert = [...insertData.cellValues];

    const numberOfValuesWithoutColumns = cellValuesToInsert.length - updatedColumns.length;
    Array.from({ length: numberOfValuesWithoutColumns }).forEach(() => {
        const newColumn = getNewColumn(columnSettings);
        updatedColumns.push(newColumn);
        newColumnIds.push(newColumn.id);
    });

    const numberOfColumnsWithoutNewValue = updatedColumns.length - cellValuesToInsert.length;
    Array.from({ length: numberOfColumnsWithoutNewValue }).forEach(() => {
        cellValuesToInsert.push(CellBlock.defaultValues());
    });

    const newRow: TableBlockRowState = {
        id: newRowId,
        ...getTableSettingsValues(rowSettings, insertData),
        cellValues: cellValuesToInsert.map((value, index) => {
            return { columnId: updatedColumns[index].id, value };
        }),
    };

    let rowsBeforeTargetIndex = state.rows.slice(0, index);
    let rowsAfterTargetIndex = state.rows.slice(index);

    newColumnIds.forEach((newColumnId) => {
        rowsBeforeTargetIndex = rowsBeforeTargetIndex.map((row) => ({
            ...row,
            cellValues: [...row.cellValues, { columnId: newColumnId, value: CellBlock.defaultValues() }],
        }));
        rowsAfterTargetIndex = rowsAfterTargetIndex.map((row) => ({
            ...row,
            cellValues: [...row.cellValues, { columnId: newColumnId, value: CellBlock.defaultValues() }],
        }));
    });

    return {
        ...state,
        columns: updatedColumns,
        rows: [...rowsBeforeTargetIndex, newRow, ...rowsAfterTargetIndex],
    };
};

export const deleteRowById = (state: TableBlockState, rowIdToDelete: string): TableBlockState => {
    return {
        ...state,
        rows: state.rows.filter(({ id }) => id !== rowIdToDelete),
    };
};

export const getDuplicatedRowInsertData = (state: TableBlockState, rowId: string, CellBlock: BlockInterface): RowInsertData | null => {
    const row = state.rows.find(({ id }) => id === rowId);
    if (!row) {
        return null;
    }

    const cellValuesInOrderOfColumns = state.columns.map((column) => {
        return row.cellValues.find((cellValue) => cellValue.columnId === column.id)?.value ?? CellBlock.defaultValues();
    });

    const { id, cellValues, ...settings } = row;

    return {
        ...settings,
        cellValues: cellValuesInOrderOfColumns,
    };
};

// Copies hidden columns as empty cells, because the paste inserts cells by position and could make hidden content visible
export const getInsertDataFromRowById = (state: TableBlockState, rowId: string, CellBlock: BlockInterface): RowInsertData | null => {
    const row = state.rows.find(({ id }) => id === rowId);
    if (!row) {
        return null;
    }

    const cellValuesInOrderOfColumns = state.columns.map((column) => {
        const cellValue = isHidden(column) ? undefined : row.cellValues.find((cellValue) => cellValue.columnId === column.id);
        return CellBlock.state2Output(cellValue?.value ?? CellBlock.defaultValues());
    });

    const { id, cellValues, ...settings } = row;

    return {
        ...settings,
        cellValues: cellValuesInOrderOfColumns,
    };
};

export const setRowSetting = (state: TableBlockState, rowId: string, key: string, value: unknown): TableBlockState => {
    return {
        ...state,
        rows: state.rows.map((row) => (row.id === rowId ? { ...row, [key]: value } : row)),
    };
};

export const moveRowToIndex = ({ state, rowId, targetIndex }: { state: TableBlockState; rowId: string; targetIndex: number }): TableBlockState => {
    const movingRow = state.rows.find(({ id }) => id === rowId);
    const isTargetIndexInTable = targetIndex >= 0 && targetIndex < state.rows.length;
    if (!movingRow || !isTargetIndexInTable) {
        return state;
    }

    const otherRows = state.rows.filter(({ id }) => id !== rowId);
    return {
        ...state,
        rows: [...otherRows.slice(0, targetIndex), movingRow, ...otherRows.slice(targetIndex)],
    };
};
