import clsx from "clsx";
import { Fragment } from "react";

import { convertTableDataToRecordList, type TableRecordCell } from "./convertTableDataToRecordList";
import {
    getCellHighlight,
    type GetTableRowOrColumnStyle,
    type RenderTableCell,
    type TableColumn,
    type TableHeaderPosition,
    type TableHighlight,
    type TableRow,
} from "./tableData";
import styles from "./TableRecordList.module.scss";

const highlightClassByHighlight: Record<TableHighlight, string> = {
    subtle: styles["cell--subtleHighlight"],
    prominent: styles["cell--prominentHighlight"],
};

type TableRecordListProps<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn> = {
    columns: Column[];
    rows: Row[];
    headerPosition: TableHeaderPosition;
    renderCell: RenderTableCell<CellValue, Column>;
    getRowOrColumnStyle: GetTableRowOrColumnStyle<Row, Column>;
    hasCellContent: (value: CellValue) => boolean;
};

export function TableRecordList<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    columns,
    rows,
    headerPosition,
    renderCell,
    getRowOrColumnStyle,
    hasCellContent,
}: TableRecordListProps<CellValue, Row, Column>) {
    const hasContent = (value: CellValue | undefined): value is CellValue => value !== undefined && hasCellContent(value);
    const hasThickBorders = (rowOrColumn: Row | Column) => getRowOrColumnStyle(rowOrColumn).hasThickBorders;
    const getHighlightClass = ({ row, column }: TableRecordCell<CellValue, Row, Column>) => {
        const highlight = getCellHighlight(getRowOrColumnStyle(row), getRowOrColumnStyle(column));
        return highlight && highlightClassByHighlight[highlight];
    };

    const records = convertTableDataToRecordList<CellValue, Row, Column>({ columns, rows, headerPosition })
        .map((record) => ({
            ...record,
            entries: record.entries.filter((entry) => hasContent(entry.label.value) || hasContent(entry.value.value)),
        }))
        .filter((record) => record.entries.length > 0);

    return (
        <table className={styles.root}>
            {records.map((record, recordIndex) => (
                <Fragment key={record.id}>
                    {recordIndex > 0 && (
                        <tbody aria-hidden="true">
                            <tr>
                                <td colSpan={2} className={styles.recordSpacer} />
                            </tr>
                        </tbody>
                    )}
                    <tbody className={clsx(hasThickBorders(record.rowOrColumn) && styles["record--thickBorders"])}>
                        {record.entries.map((entry) => (
                            <tr key={entry.id} className={clsx(styles.row, hasThickBorders(entry.rowOrColumn) && styles["row--thickBorders"])}>
                                {hasContent(entry.label.value) && (
                                    <th
                                        scope="row"
                                        className={clsx(
                                            styles.cell,
                                            styles["cell--label"],
                                            getHighlightClass(entry.label),
                                            hasThickBorders(record.headerRowOrColumn) && styles["cell--thickLabelBorder"],
                                        )}
                                    >
                                        <div className={styles.cell__content}>{renderCell(entry.label.value, entry.label.column)}</div>
                                    </th>
                                )}
                                <td
                                    colSpan={hasContent(entry.label.value) ? undefined : 2}
                                    className={clsx(styles.cell, getHighlightClass(entry.value))}
                                >
                                    {hasContent(entry.value.value) && (
                                        <div className={styles.cell__content}>{renderCell(entry.value.value, entry.value.column)}</div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Fragment>
            ))}
        </table>
    );
}
