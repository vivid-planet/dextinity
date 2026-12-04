import type { ReactNode } from "react";

export type TableColumnSize = "extraSmall" | "small" | "standard" | "large" | "extraLarge";

export type TableColumn = {
    id: string;
    size: TableColumnSize;
};

export type TableRow<CellValue> = {
    id: string;
    cellValues: Array<{ columnId: string; value: CellValue }>;
};

export type TableHeaderPosition = "firstRow" | "firstColumn";

export type RenderTableCell<CellValue, Column extends TableColumn = TableColumn> = (value: CellValue, column: Column) => ReactNode;

export type TableHighlight = "subtle" | "prominent";

export type TableRowOrColumnStyle = {
    highlight?: TableHighlight;
    hasThickBorders?: boolean;
};

export type GetTableRowOrColumnStyle<Row, Column> = (rowOrColumn: Row | Column) => TableRowOrColumnStyle;

export const getHighlightedRowOrColumnStyle = ({ highlighted }: { highlighted: boolean }): TableRowOrColumnStyle => ({
    highlight: highlighted ? "subtle" : undefined,
});

export function getCellHighlight(rowStyle: TableRowOrColumnStyle, columnStyle: TableRowOrColumnStyle): TableHighlight | undefined {
    if (rowStyle.highlight === "prominent" || columnStyle.highlight === "prominent") {
        return "prominent";
    }

    return rowStyle.highlight ?? columnStyle.highlight;
}

export function findCellValue<CellValue>(row: TableRow<CellValue>, column: TableColumn): CellValue | undefined {
    return row.cellValues.find((cellValue) => cellValue.columnId === column.id)?.value;
}
