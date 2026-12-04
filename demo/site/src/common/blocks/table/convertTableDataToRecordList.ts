import { findCellValue, type TableColumn, type TableHeaderPosition, type TableRow } from "./tableData";

export type TableRecordCell<CellValue, Row, Column> = {
    value: CellValue | undefined;
    row: Row;
    column: Column;
};

type TableRecordEntry<CellValue, Row, Column> = {
    id: string;
    rowOrColumn: Row | Column;
    label: TableRecordCell<CellValue, Row, Column>;
    value: TableRecordCell<CellValue, Row, Column>;
};

type TableRecord<CellValue, Row, Column> = {
    id: string;
    rowOrColumn: Row | Column;
    headerRowOrColumn: Row | Column;
    entries: TableRecordEntry<CellValue, Row, Column>[];
};

function toRecordCell<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>(
    row: Row,
    column: Column,
): TableRecordCell<CellValue, Row, Column> {
    return {
        value: findCellValue(row, column),
        row,
        column,
    };
}

type TableData<Row, Column> = {
    columns: Column[];
    rows: Row[];
};

function convertRowsToRecords<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    columns,
    rows,
}: TableData<Row, Column>): TableRecord<CellValue, Row, Column>[] {
    const [headerRow, ...recordRows] = rows;

    if (!headerRow) {
        return [];
    }

    return recordRows.map((recordRow) => ({
        id: recordRow.id,
        rowOrColumn: recordRow,
        headerRowOrColumn: headerRow,
        entries: columns.map((column) => ({
            id: column.id,
            rowOrColumn: column,
            label: toRecordCell(headerRow, column),
            value: toRecordCell(recordRow, column),
        })),
    }));
}

function convertColumnsToRecords<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    columns,
    rows,
}: TableData<Row, Column>): TableRecord<CellValue, Row, Column>[] {
    const [headerColumn, ...recordColumns] = columns;

    if (!headerColumn) {
        return [];
    }

    return recordColumns.map((recordColumn) => ({
        id: recordColumn.id,
        rowOrColumn: recordColumn,
        headerRowOrColumn: headerColumn,
        entries: rows.map((row) => ({
            id: row.id,
            rowOrColumn: row,
            label: toRecordCell(row, headerColumn),
            value: toRecordCell(row, recordColumn),
        })),
    }));
}

export function convertTableDataToRecordList<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    headerPosition,
    ...tableData
}: TableData<Row, Column> & { headerPosition: TableHeaderPosition }): TableRecord<CellValue, Row, Column>[] {
    return headerPosition === "firstRow" ? convertRowsToRecords(tableData) : convertColumnsToRecords(tableData);
}
