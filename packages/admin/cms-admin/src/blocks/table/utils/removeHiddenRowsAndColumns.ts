import type { TableBlockState } from "../../createTableBlock";
import { isHidden } from "../defaultTableSettings";

/**
 * Removes what the API outputs only with `includeInvisibleContent`: hidden rows, hidden columns and the cells that are not in a visible column.
 */
export function removeHiddenRowsAndColumns<CellState>(state: TableBlockState<CellState>): TableBlockState<CellState> {
    const visibleColumns = state.columns.filter((column) => !isHidden(column));
    const visibleColumnIds = new Set(visibleColumns.map((column) => column.id));
    // A cell of a hidden column stays hidden when a visible column has the same id
    const hiddenColumnIds = new Set(state.columns.filter(isHidden).map((column) => column.id));
    const isInVisibleColumn = ({ columnId }: { columnId: string }) => visibleColumnIds.has(columnId) && !hiddenColumnIds.has(columnId);

    return {
        columns: visibleColumns,
        rows: state.rows.filter((row) => !isHidden(row)).map((row) => ({ ...row, cellValues: row.cellValues.filter(isInVisibleColumn) })),
    };
}
