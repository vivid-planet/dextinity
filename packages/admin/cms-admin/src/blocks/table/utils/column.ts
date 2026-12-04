import { v4 as uuid } from "uuid";
import { z } from "zod";

import type { TableBlockColumnState, TableBlockState } from "../../createTableBlock";
import { getTableSettingsValues, type TableSettingsDeclaration, type TableSettingsValues } from "../createTableSettings";
import { isHidden } from "../defaultTableSettings";
import type { TableBlockConfig } from "../TableBlockContext";
import { insertRowDataAtIndex, type RowInsertData } from "./row";
import { rteSchema } from "./rteSchema";

export const getNewColumn = (columnSettings: TableSettingsDeclaration): TableBlockColumnState => {
    return { id: uuid(), ...getTableSettingsValues(columnSettings) };
};

// Keeps the settings, which are validated when the column is inserted
export const columnInsertSchema = z.looseObject({
    cellValues: z.array(rteSchema),
});

export type ColumnInsertData = TableSettingsValues & {
    cellValues: unknown[];
};

export const getDuplicatedColumnInsertData = (
    state: TableBlockState,
    columnIndex: number,
    { CellBlock, columnSettings }: TableBlockConfig,
): ColumnInsertData | null => {
    const sourceColumn = state.columns[columnIndex];

    if (!sourceColumn) {
        return null;
    }

    const sourceCellsValues = state.rows.map(({ cellValues }) => cellValues.find((cellValue) => cellValue.columnId === sourceColumn.id));
    const newCellValues = sourceCellsValues.map((sourceCellValue) => sourceCellValue?.value ?? CellBlock.defaultValues());

    return {
        ...getTableSettingsValues(columnSettings, sourceColumn),
        cellValues: newCellValues,
    };
};

// Copies an empty cell for a hidden row, because the paste inserts the cells by position and could put the content into a visible row
export const getInsertDataFromColumnById = (
    state: TableBlockState,
    columnId: string,
    { CellBlock, rowSettings, columnSettings }: TableBlockConfig,
): ColumnInsertData | null => {
    const column = state.columns.find(({ id }) => id === columnId);
    if (!column) {
        return null;
    }

    return {
        ...getTableSettingsValues(columnSettings, column),
        cellValues: state.rows.map((row) => {
            const cellValueOfColumn = isHidden(rowSettings, row) ? undefined : row.cellValues.find((cellValue) => cellValue.columnId === columnId);
            return CellBlock.state2Output(cellValueOfColumn?.value ?? CellBlock.defaultValues());
        }),
    };
};

export const insertColumnDataAtIndex = (
    state: TableBlockState,
    columnInsertData: ColumnInsertData,
    index: number,
    table: TableBlockConfig,
    newColumnId: string = uuid(),
): TableBlockState => {
    const { CellBlock } = table;
    const numberOfRowsToBeAdded = columnInsertData.cellValues.length - state.rows.length;

    for (let i = 0; i < numberOfRowsToBeAdded; i++) {
        const newRowInsertData: RowInsertData = {
            cellValues: state.columns.map(() => CellBlock.defaultValues()),
        };
        state = insertRowDataAtIndex(state, newRowInsertData, state.rows.length, table);
    }

    const columnsBeforeIndex = state.columns.slice(0, index);
    const columnsAfterIndex = state.columns.slice(index);
    const newColumn: TableBlockColumnState = {
        id: newColumnId,
        ...getTableSettingsValues(table.columnSettings, columnInsertData),
    };

    return {
        ...state,
        columns: [...columnsBeforeIndex, newColumn, ...columnsAfterIndex],
        rows: state.rows.map((row, rowIndex) => {
            const newCell = { columnId: newColumn.id, value: columnInsertData.cellValues[rowIndex] ?? CellBlock.defaultValues() };
            return {
                ...row,
                cellValues: [...row.cellValues, newCell],
            };
        }),
    };
};

export const removeColumnFromState = (state: TableBlockState, columnId: string): TableBlockState => {
    return {
        ...state,
        columns: state.columns.filter((column) => column.id !== columnId),
        rows: state.rows.map((row) => ({
            ...row,
            cellValues: row.cellValues.filter((cellValue) => cellValue.columnId !== columnId),
        })),
    };
};

export const setColumnSetting = (state: TableBlockState, columnId: string, key: string, value: unknown): TableBlockState => {
    return {
        ...state,
        columns: state.columns.map((column) => (column.id === columnId ? { ...column, [key]: value } : column)),
    };
};

export const moveColumnToIndex = ({
    state,
    columnId,
    targetIndex,
}: {
    state: TableBlockState;
    columnId: string;
    targetIndex: number;
}): TableBlockState => {
    const movingColumn = state.columns.find(({ id }) => id === columnId);
    const isTargetIndexInTable = targetIndex >= 0 && targetIndex < state.columns.length;
    if (!movingColumn || !isTargetIndexInTable) {
        return state;
    }

    const otherColumns = state.columns.filter(({ id }) => id !== columnId);
    return {
        ...state,
        columns: [...otherColumns.slice(0, targetIndex), movingColumn, ...otherColumns.slice(targetIndex)],
    };
};
