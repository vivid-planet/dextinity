import clsx from "clsx";

import {
    findCellValue,
    getCellHighlight,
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

const highlightClassByHighlight: Record<TableHighlight, string | undefined> = {
    plain: undefined,
    subtle: styles["cell--highlighted"],
    prominent: styles["cell--prominentHighlighted"],
};

const headerCellScopeByHeaderPosition: Record<TableHeaderPosition, "col" | "row"> = {
    firstRow: "col",
    firstColumn: "row",
};

export type TableGridProps<CellValue> = {
    columns: TableColumn[];
    rows: TableRow<CellValue>[];
    renderCell: RenderTableCell<CellValue>;
    headerPosition?: TableHeaderPosition;
    hasMinimumColumnWidths?: boolean;
};

export function TableGrid<CellValue>({ columns, rows, renderCell, headerPosition, hasMinimumColumnWidths }: TableGridProps<CellValue>) {
    const headerCellScope = headerPosition === undefined ? undefined : headerCellScopeByHeaderPosition[headerPosition];

    return (
        <table className={styles.root}>
            <tbody>
                {rows.map((row, rowIndex) => (
                    <tr key={row.id} className={styles.row}>
                        {columns.map((column, columnIndex) => {
                            const cellValue = findCellValue(row, column);
                            const isHeaderCell =
                                (headerPosition === "firstRow" && rowIndex === 0) || (headerPosition === "firstColumn" && columnIndex === 0);
                            const CellTag = isHeaderCell ? "th" : "td";

                            return (
                                <CellTag
                                    key={column.id}
                                    scope={isHeaderCell ? headerCellScope : undefined}
                                    className={clsx(
                                        styles.cell,
                                        highlightClassByHighlight[getCellHighlight(row, column)],
                                        row.thickBorders && styles["cell--thickRowBorders"],
                                        column.thickBorders && styles["cell--thickColumnBorders"],
                                        hasMinimumColumnWidths && minimumWidthClassByColumnSize[column.size],
                                    )}
                                >
                                    {cellValue !== undefined && <div className={styles.cell__content}>{renderCell(cellValue, { row, column })}</div>}
                                </CellTag>
                            );
                        })}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
