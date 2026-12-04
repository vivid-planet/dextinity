import clsx from "clsx";

import {
    findCellValue,
    getCellHighlight,
    type GetTableRowOrColumnStyle,
    type RenderTableCell,
    type TableColumn,
    type TableColumnSize,
    type TableHeaderPosition,
    type TableHighlight,
    type TableRow,
} from "./tableData";
import styles from "./TableGrid.module.scss";

const minimumWidthClassByColumnSize: Record<TableColumnSize, string> = {
    extraSmall: styles["cell--minWidthExtraSmall"],
    small: styles["cell--minWidthSmall"],
    standard: styles["cell--minWidthStandard"],
    large: styles["cell--minWidthLarge"],
    extraLarge: styles["cell--minWidthExtraLarge"],
};

const highlightClassByHighlight: Record<TableHighlight, string> = {
    subtle: styles["cell--subtleHighlight"],
    prominent: styles["cell--prominentHighlight"],
};

const headerCellScopeByHeaderPosition: Record<TableHeaderPosition, "col" | "row"> = {
    firstRow: "col",
    firstColumn: "row",
};

export type TableGridProps<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn> = {
    columns: Column[];
    rows: Row[];
    renderCell: RenderTableCell<CellValue, Column>;
    getRowOrColumnStyle: GetTableRowOrColumnStyle<Row, Column>;
    headerPosition?: TableHeaderPosition;
    hasMinimumColumnWidths?: boolean;
};

export function TableGrid<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    columns,
    rows,
    renderCell,
    getRowOrColumnStyle,
    headerPosition,
    hasMinimumColumnWidths,
}: TableGridProps<CellValue, Row, Column>) {
    const headerCellScope = headerPosition === undefined ? undefined : headerCellScopeByHeaderPosition[headerPosition];

    return (
        <table className={styles.root}>
            <tbody>
                {rows.map((row, rowIndex) => (
                    <tr key={row.id} className={styles.row}>
                        {columns.map((column, columnIndex) => {
                            const cellValue = findCellValue(row, column);
                            const rowStyle = getRowOrColumnStyle(row);
                            const columnStyle = getRowOrColumnStyle(column);
                            const cellHighlight = getCellHighlight(rowStyle, columnStyle);
                            const isHeaderCell =
                                (headerPosition === "firstRow" && rowIndex === 0) || (headerPosition === "firstColumn" && columnIndex === 0);
                            const CellTag = isHeaderCell ? "th" : "td";

                            return (
                                <CellTag
                                    key={column.id}
                                    scope={isHeaderCell ? headerCellScope : undefined}
                                    className={clsx(
                                        styles.cell,
                                        cellHighlight && highlightClassByHighlight[cellHighlight],
                                        rowStyle.hasThickBorders && styles["cell--thickRowBorders"],
                                        columnStyle.hasThickBorders && styles["cell--thickColumnBorders"],
                                        hasMinimumColumnWidths && minimumWidthClassByColumnSize[column.size],
                                    )}
                                >
                                    {cellValue !== undefined && <div className={styles.cell__content}>{renderCell(cellValue, column)}</div>}
                                </CellTag>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
