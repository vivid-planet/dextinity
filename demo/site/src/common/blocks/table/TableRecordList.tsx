import clsx from "clsx";
import { Fragment } from "react";

import { convertTableDataToRecordList } from "./convertTableDataToRecordList";
import type { RenderTableCell, TableColumn, TableHeaderPosition, TableHighlight, TableRow } from "./tableData";
import styles from "./TableRecordList.module.scss";

const highlightClassByHighlight: Record<TableHighlight, string | undefined> = {
    plain: undefined,
    subtle: styles["cell--highlighted"],
    prominent: styles["cell--prominentHighlighted"],
};

type TableRecordListProps<CellValue> = {
    columns: TableColumn[];
    rows: TableRow<CellValue>[];
    headerPosition: TableHeaderPosition;
    renderCell: RenderTableCell<CellValue>;
    hasCellContent: (value: CellValue) => boolean;
};

export function TableRecordList<CellValue>({ columns, rows, headerPosition, renderCell, hasCellContent }: TableRecordListProps<CellValue>) {
    const hasContent = (value: CellValue | undefined): value is CellValue => value !== undefined && hasCellContent(value);
    const records = convertTableDataToRecordList({ columns, rows, headerPosition })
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
                    <tbody className={clsx(record.hasThickBorders && styles["record--thickBorders"])}>
                        {record.entries.map((entry) => (
                            <tr key={entry.id} className={clsx(styles.row, entry.hasThickBorders && styles["row--thickBorders"])}>
                                {hasContent(entry.label.value) && (
                                    <th
                                        scope="row"
                                        className={clsx(
                                            styles.cell,
                                            styles["cell--label"],
                                            highlightClassByHighlight[entry.label.highlight],
                                            record.hasThickLabelBorders && styles["cell--thickLabelBorder"],
                                        )}
                                    >
                                        <div className={styles.cell__content}>{renderCell(entry.label.value, entry.label)}</div>
                                    </th>
                                )}
                                <td
                                    colSpan={hasContent(entry.label.value) ? undefined : 2}
                                    className={clsx(styles.cell, highlightClassByHighlight[entry.value.highlight])}
                                >
                                    {hasContent(entry.value.value) && (
                                        <div className={styles.cell__content}>{renderCell(entry.value.value, entry.value)}</div>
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
