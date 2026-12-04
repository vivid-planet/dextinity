import type { TableBlockData } from "@src/blocks.generated";
import clsx from "clsx";

import styles from "./ResponsiveTable.module.scss";
import type { GetTableRowOrColumnStyle, RenderTableCell, TableColumn, TableRow } from "./tableData";
import { TableGrid, type TableGridProps } from "./TableGrid";
import { TableLayout } from "./TableLayout";
import { TableRecordList } from "./TableRecordList";

type ResponsiveTableProps<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn> = {
    columns: Column[];
    rows: Row[];
    responsiveBehavior: TableBlockData["responsiveBehavior"];
    renderCell: RenderTableCell<CellValue, Column>;
    getRowOrColumnStyle: GetTableRowOrColumnStyle<Row, Column>;
    hasCellContent: (value: CellValue) => boolean;
};

export function ResponsiveTable<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>({
    columns,
    rows,
    responsiveBehavior,
    renderCell,
    getRowOrColumnStyle,
    hasCellContent,
}: ResponsiveTableProps<CellValue, Row, Column>) {
    if (rows.length === 0 || columns.length === 0) {
        return null;
    }

    const tableProps = { columns, rows, renderCell, getRowOrColumnStyle };

    if (responsiveBehavior === "none") {
        return (
            <TableLayout>
                <div className={styles.tableContainer}>
                    <TableGrid {...tableProps} />
                </div>
            </TableLayout>
        );
    }

    if (responsiveBehavior === "scrollSideways") {
        return (
            <TableLayout>
                <ScrollableTableGrid {...tableProps} />
            </TableLayout>
        );
    }

    const headerPosition = responsiveBehavior === "listByRow" ? "firstRow" : "firstColumn";
    const hasRecords = headerPosition === "firstRow" ? rows.length > 1 : columns.length > 1;

    if (!hasRecords) {
        return (
            <TableLayout>
                <ScrollableTableGrid {...tableProps} headerPosition={headerPosition} />
            </TableLayout>
        );
    }

    return (
        <TableLayout>
            <div className={styles.grid}>
                <ScrollableTableGrid {...tableProps} headerPosition={headerPosition} />
            </div>
            <div className={clsx(styles.tableContainer, styles.recordList)}>
                <TableRecordList {...tableProps} headerPosition={headerPosition} hasCellContent={hasCellContent} />
            </div>
        </TableLayout>
    );
}

function ScrollableTableGrid<CellValue, Row extends TableRow<CellValue>, Column extends TableColumn>(props: TableGridProps<CellValue, Row, Column>) {
    return (
        <div
            tabIndex={0} // Lets the keyboard scroll the table
            className={clsx(styles.tableContainer, styles["tableContainer--scrollable"])}
        >
            <TableGrid {...props} hasMinimumColumnWidths />
        </div>
    );
}
