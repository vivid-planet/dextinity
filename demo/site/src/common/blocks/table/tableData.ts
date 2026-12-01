import type { ReactNode } from "react";

export type TableColumnSize = "extraSmall" | "small" | "standard" | "large" | "extraLarge";

export type TableHighlight = "plain" | "subtle" | "prominent";

// A table has either the `highlighted` checkbox or the `highlight` select, which offers several strengths
type TableHighlightSettings = {
    highlighted?: boolean;
    highlight?: TableHighlight;
};

export type TableColumn = TableHighlightSettings & {
    id: string;
    size: TableColumnSize;
    thickBorders?: boolean;
};

export type TableRow<CellValue> = TableHighlightSettings & {
    id: string;
    thickBorders?: boolean;
    cellValues: Array<{ columnId: string; value: CellValue }>;
};

export type TableHeaderPosition = "firstRow" | "firstColumn";

export type RenderTableCell<CellValue> = (value: CellValue, cell: { row: TableRow<CellValue>; column: TableColumn }) => ReactNode;

const tableHighlightsByStrength: TableHighlight[] = ["plain", "subtle", "prominent"];

const getHighlight = ({ highlighted, highlight }: TableHighlightSettings): TableHighlight => highlight ?? (highlighted ? "subtle" : "plain");

export function getCellHighlight(row: TableHighlightSettings, column: TableHighlightSettings): TableHighlight {
    const rowHighlight = getHighlight(row);
    const columnHighlight = getHighlight(column);

    return tableHighlightsByStrength.indexOf(rowHighlight) > tableHighlightsByStrength.indexOf(columnHighlight) ? rowHighlight : columnHighlight;
}

export function findCellValue<CellValue>(row: TableRow<CellValue>, column: TableColumn): CellValue | undefined {
    return row.cellValues.find((cellValue) => cellValue.columnId === column.id)?.value;
}
