import { findCellValue, getCellHighlight, type TableColumn, type TableHeaderPosition, type TableHighlight, type TableRow } from "./tableData";

type TableRecordCell<CellValue> = {
    value: CellValue | undefined;
    row: TableRow<CellValue>;
    column: TableColumn;
    highlight: TableHighlight;
};

type TableRecordEntry<CellValue> = {
    id: string;
    // A record shows a row or column of the table as an entry, so the borders of that row or column surround the entry
    hasThickBorders: boolean;
    label: TableRecordCell<CellValue>;
    value: TableRecordCell<CellValue>;
};

type TableRecord<CellValue> = {
    id: string;
    // The row or column the record shows
    hasThickBorders: boolean;
    // The header row or column, whose cells are the labels of the entries
    hasThickLabelBorders: boolean;
    entries: TableRecordEntry<CellValue>[];
};

function toRecordCell<CellValue>(row: TableRow<CellValue>, column: TableColumn): TableRecordCell<CellValue> {
    return {
        value: findCellValue(row, column),
        row,
        column,
        highlight: getCellHighlight(row, column),
    };
}

type TableData<CellValue> = {
    columns: TableColumn[];
    rows: TableRow<CellValue>[];
};

function convertRowsToRecords<CellValue>({ columns, rows }: TableData<CellValue>): TableRecord<CellValue>[] {
    const [headerRow, ...recordRows] = rows;

    if (!headerRow) {
        return [];
    }

    return recordRows.map((recordRow) => ({
        id: recordRow.id,
        hasThickBorders: recordRow.thickBorders ?? false,
        hasThickLabelBorders: headerRow.thickBorders ?? false,
        entries: columns.map((column) => ({
            id: column.id,
            hasThickBorders: column.thickBorders ?? false,
            label: toRecordCell(headerRow, column),
            value: toRecordCell(recordRow, column),
        })),
    }));
}

function convertColumnsToRecords<CellValue>({ columns, rows }: TableData<CellValue>): TableRecord<CellValue>[] {
    const [headerColumn, ...recordColumns] = columns;

    if (!headerColumn) {
        return [];
    }

    return recordColumns.map((recordColumn) => ({
        id: recordColumn.id,
        hasThickBorders: recordColumn.thickBorders ?? false,
        hasThickLabelBorders: headerColumn.thickBorders ?? false,
        entries: rows.map((row) => ({
            id: row.id,
            hasThickBorders: row.thickBorders ?? false,
            label: toRecordCell(row, headerColumn),
            value: toRecordCell(row, recordColumn),
        })),
    }));
}

export function convertTableDataToRecordList<CellValue>({
    headerPosition,
    ...tableData
}: TableData<CellValue> & { headerPosition: TableHeaderPosition }): TableRecord<CellValue>[] {
    return headerPosition === "firstRow" ? convertRowsToRecords(tableData) : convertColumnsToRecords(tableData);
}
