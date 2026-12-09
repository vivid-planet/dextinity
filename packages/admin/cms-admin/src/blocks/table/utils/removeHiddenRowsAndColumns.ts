import type { TableBlockState } from "../../createTableBlock";
import { isHidden } from "../defaultTableSettings";

export function removeHiddenRowsAndColumns<CellState>(state: TableBlockState<CellState>): TableBlockState<CellState> {
    const hiddenColumnIds = new Set(state.columns.filter(isHidden).map((column) => column.id));
    const isInVisibleColumn = ({ columnId }: { columnId: string }) => !hiddenColumnIds.has(columnId);

    return {
        columns: state.columns.filter((column) => !isHidden(column)),
        rows: state.rows.filter((row) => !isHidden(row)).map((row) => ({ ...row, cellValues: row.cellValues.filter(isInVisibleColumn) })),
    };
}
