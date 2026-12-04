export type CellPosition = {
    columnId: string;
    rowId: string;
};

const cellKeySeparator = ":";

export const createCellKey = ({ columnId, rowId }: CellPosition) => `${columnId}${cellKeySeparator}${rowId}`;

export const createCellRoute = (tableRoute: string, cell: CellPosition) => `${tableRoute}#${createCellKey(cell)}`;

export const parseCellHash = (hash: string): CellPosition | undefined => {
    // A block inside the cell appends its own route to the cell route,
    // e.g. `#column:row#text` for a one-of block or `#column:row/item/edit` for a list block
    const [cellKey] = hash.replace(/^#/, "").split(/[#/]/);
    const [columnId, rowId] = cellKey.split(cellKeySeparator);
    if (!columnId || !rowId) {
        return undefined;
    }
    return { columnId, rowId };
};
