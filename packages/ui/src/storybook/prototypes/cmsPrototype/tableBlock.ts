import { paragraphs, plainText } from "./richText";

type Fields = Record<string, string>;

export type ColumnSize = "extraSmall" | "small" | "standard" | "large" | "extraLarge";

export interface TableColumn {
    id: string;
    size: ColumnSize;
    highlighted: boolean;
}

export interface TableRow {
    id: string;
    highlighted: boolean;
}

export type TableAxis = "row" | "column";

export const columnSizes: { value: ColumnSize; label: string; minWidth: number }[] = [
    { value: "extraSmall", label: "Extra small", minWidth: 60 },
    { value: "small", label: "Small", minWidth: 100 },
    { value: "standard", label: "Standard", minWidth: 150 },
    { value: "large", label: "Large", minWidth: 220 },
    { value: "extraLarge", label: "Extra large", minWidth: 300 },
];

export const responsiveBehaviors = [
    { value: "scrollSideways", label: "Scroll sideways" },
    { value: "none", label: "None" },
    { value: "listByRow", label: "List by row (first row as headings)" },
    { value: "listByColumn", label: "List by column (first column as headings)" },
];

const cellPrefix = "cell.";

/** The field with the text of a cell. Each cell has its own, so it can be edited and undone on its own. */
export function cellKey(rowId: string, columnId: string) {
    return `${cellPrefix}${rowId}.${columnId}`;
}

function isCellKey(key: string) {
    return key.startsWith(cellPrefix);
}

const newRow = (): TableRow => ({ id: crypto.randomUUID(), highlighted: false });
const newColumn = (): TableColumn => ({ id: crypto.randomUUID(), highlighted: false, size: "standard" });

const ordersToFields = (columns: TableColumn[], rows: TableRow[]): Fields => ({ columns: JSON.stringify(columns), rows: JSON.stringify(rows) });

export function readTable(fields: Fields): { columns: TableColumn[]; rows: TableRow[] } {
    return { columns: JSON.parse(fields.columns), rows: JSON.parse(fields.rows) };
}

/** A table with the texts, whose first row is highlighted as its head. */
export function createTable(texts: string[][]): Fields {
    const columns = texts[0].map(newColumn);
    const rows = texts.map((_, index) => ({ ...newRow(), highlighted: index === 0 }));
    const cells = rows.flatMap((row, rowIndex) =>
        columns.map((column, columnIndex) => {
            const text = texts[rowIndex][columnIndex] ?? "";
            return [cellKey(row.id, column.id), text === "" ? "" : paragraphs(text)];
        }),
    );
    return { ...ordersToFields(columns, rows), ...Object.fromEntries(cells) };
}

export function createTableFields(): Fields {
    return { responsiveBehavior: "scrollSideways", ...createTable(Array.from({ length: 3 }, () => ["", "", ""])) };
}

/** The keys of all cells, row by row. */
export function cellKeys(fields: Fields) {
    const { columns, rows } = readTable(fields);
    return rows.flatMap((row) => columns.map((column) => cellKey(row.id, column.id)));
}

function changeOrder<Item extends { id: string }>(fields: Fields, axis: TableAxis, change: (items: Item[]) => Item[]): Fields {
    const key = axis === "row" ? "rows" : "columns";
    return { ...fields, [key]: JSON.stringify(change(JSON.parse(fields[key]))) };
}

export function insertLine(fields: Fields, axis: TableAxis, index: number): Fields {
    return changeOrder(fields, axis, (items) => items.toSpliced(index, 0, axis === "row" ? newRow() : newColumn()));
}

export function moveLine(fields: Fields, axis: TableAxis, fromIndex: number, toIndex: number): Fields {
    return changeOrder(fields, axis, (items) => items.toSpliced(fromIndex, 1).toSpliced(toIndex, 0, items[fromIndex]));
}

/** Removes a row or column. The last one stays, as a table has at least one cell. */
export function removeLine(fields: Fields, axis: TableAxis, id: string): Fields {
    return changeOrder(fields, axis, (items) => (items.length > 1 ? items.filter((item) => item.id !== id) : items));
}

export function duplicateLine(fields: Fields, axis: TableAxis, id: string): Fields {
    const { columns, rows } = readTable(fields);
    const index = (axis === "row" ? rows : columns).findIndex((line) => line.id === id);
    return pasteLine(fields, index + 1, copyLine(fields, axis, id));
}

export function toggleHighlight(fields: Fields, axis: TableAxis, id: string): Fields {
    return changeOrder<TableRow>(fields, axis, (items) => items.map((item) => (item.id === id ? { ...item, highlighted: !item.highlighted } : item)));
}

export function setColumnSize(fields: Fields, id: string, size: ColumnSize): Fields {
    return changeOrder<TableColumn>(fields, "column", (items) => items.map((item) => (item.id === id ? { ...item, size } : item)));
}

/** The cells of copied spreadsheet cells: tabs between columns, line breaks between rows, and quotes around cells with either. */
export function parseCells(text: string): string[][] {
    const source = text.replace(/\r\n?/g, "\n").replace(/\n$/, "");
    const rows: string[][] = [[]];
    // Quotes belong to the text unless they enclose the whole cell
    for (const [, quoted, plain, end] of source.matchAll(/(?:"((?:[^"]|"")*)"(?=[\t\n]|$)|([^\t\n]*))(\t|\n|$)/g)) {
        rows[rows.length - 1].push(quoted?.replace(/""/g, '"') ?? plain);
        if (end === "") {
            break;
        }
        if (end === "\n") {
            rows.push([]);
        }
    }
    return rows;
}

/** Fills the cells from the given one on. The table grows when there are more than it has. */
export function pasteCells(fields: Fields, rowIndex: number, columnIndex: number, cells: string[][]): Fields {
    const { columns, rows } = readTable(fields);
    const columnCount = columnIndex + Math.max(...cells.map((row) => row.length));
    const nextColumns = [...columns, ...Array.from({ length: Math.max(0, columnCount - columns.length) }, newColumn)];
    const nextRows = [...rows, ...Array.from({ length: Math.max(0, rowIndex + cells.length - rows.length) }, newRow)];
    const texts = cells.flatMap((row, rowOffset) =>
        row.map((text, columnOffset) => [
            cellKey(nextRows[rowIndex + rowOffset].id, nextColumns[columnIndex + columnOffset].id),
            text.trim() === "" ? "" : paragraphs(...text.split("\n")),
        ]),
    );
    return { ...fields, ...ordersToFields(nextColumns, nextRows), ...Object.fromEntries(texts) };
}

/** A copied row or column with the formatted texts of its cells. */
export interface CopiedLine {
    axis: TableAxis;
    line: TableRow | TableColumn;
    cells: string[];
}

export function copyLine(fields: Fields, axis: TableAxis, id: string): CopiedLine {
    const { columns, rows } = readTable(fields);
    const lines: (TableRow | TableColumn)[] = axis === "row" ? rows : columns;
    const keys = axis === "row" ? columns.map((column) => cellKey(id, column.id)) : rows.map((row) => cellKey(row.id, id));
    return { axis, line: lines.find((line) => line.id === id) ?? newColumn(), cells: keys.map((key) => fields[key] ?? "") };
}

/** Inserts the copied row or column. Cells beyond the table's size are left out. */
export function pasteLine(fields: Fields, index: number, { axis, line, cells }: CopiedLine): Fields {
    const { columns, rows } = readTable(fields);
    const id = crypto.randomUUID();
    const crossing: { id: string }[] = axis === "row" ? columns : rows;
    const texts = crossing.map((other, cellIndex) => [axis === "row" ? cellKey(id, other.id) : cellKey(other.id, id), cells[cellIndex] ?? ""]);
    return { ...changeOrder(fields, axis, (items) => items.toSpliced(index, 0, { ...line, id })), ...Object.fromEntries(texts) };
}

/** The text of a cell as a spreadsheet takes it. */
export function cellText(cell: string | undefined) {
    const text = plainText(cell);
    return /[\t\n"]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The row or column as a spreadsheet takes it. */
export function lineText({ axis, cells }: CopiedLine) {
    return cells.map(cellText).join(axis === "row" ? "\t" : "\n");
}

/** Takes a change back in the table as it is now, so rows, columns, and texts from after the change stay. */
export function undoTableChange(current: Fields, before: Fields, after: Fields): Fields {
    const order = (key: "rows" | "columns") => {
        const [now, old, changed] = [current, before, after].map((fields) => JSON.parse(fields[key]) as { id: string }[]);
        const has = (lines: { id: string }[], id: string) => lines.some((line) => line.id === id);
        const kept = now.filter(({ id }) => has(old, id) || !has(changed, id));
        const restored = old.reduce(
            (lines, line, index) => (has(changed, line.id) || has(lines, line.id) ? lines : lines.toSpliced(index, 0, line)),
            kept,
        );
        return JSON.stringify(restored);
    };
    const changedCells = Object.keys(after).filter((key) => isCellKey(key) && after[key] !== before[key]);
    // Saving in between drops the texts of deleted rows and columns
    const savedAway = Object.fromEntries(Object.entries(before).filter(([key]) => isCellKey(key) && current[key] == null));
    const undone: Fields = { ...current, ...savedAway, rows: order("rows"), columns: order("columns") };
    for (const key of changedCells) {
        if (before[key] == null) {
            delete undone[key];
        } else {
            undone[key] = before[key];
        }
    }
    return undone;
}

/** The table without the texts of deleted cells, which stay until saving to undo the deletion. */
export function withoutUnusedCells(fields: Fields): Fields {
    const used = new Set(cellKeys(fields));
    return Object.fromEntries(Object.entries(fields).filter(([key]) => !isCellKey(key) || used.has(key)));
}

export function isTableEmpty(fields: Fields) {
    return cellKeys(fields).every((key) => plainText(fields[key]) === "");
}

/** The texts of the first row that has any, as the table's title. */
export function tableTitle(fields: Fields) {
    const { columns, rows } = readTable(fields);
    for (const row of rows) {
        const texts = columns.map((column) => plainText(fields[cellKey(row.id, column.id)]).replace(/\n/g, " ")).filter((text) => text !== "");
        if (texts.length > 0) {
            return texts.join(" · ");
        }
    }
    return undefined;
}

export function tableSummary(fields: Fields) {
    const { columns, rows } = readTable(fields);
    return `${rows.length} ${rows.length === 1 ? "row" : "rows"} × ${columns.length} ${columns.length === 1 ? "column" : "columns"}`;
}

interface RecordCell {
    key: string;
    highlighted: boolean;
}

/** The table as a list for small screens: an entry per row or column, with the first row or column as the names of its values. */
export function tableRecords(fields: Fields, by: TableAxis): { id: string; entries: { label: RecordCell; value: RecordCell }[] }[] {
    const { columns, rows } = readTable(fields);
    const cell = (row: TableRow, column: TableColumn) => ({ key: cellKey(row.id, column.id), highlighted: row.highlighted || column.highlighted });
    const isFilled = ({ label, value }: { label: RecordCell; value: RecordCell }) =>
        plainText(fields[label.key]) !== "" || plainText(fields[value.key]) !== "";
    const records =
        by === "row"
            ? rows
                  .slice(1)
                  .map((row) => ({ id: row.id, entries: columns.map((column) => ({ label: cell(rows[0], column), value: cell(row, column) })) }))
            : columns
                  .slice(1)
                  .map((column) => ({ id: column.id, entries: rows.map((row) => ({ label: cell(row, columns[0]), value: cell(row, column) })) }));
    return records.map((record) => ({ ...record, entries: record.entries.filter(isFilled) })).filter(({ entries }) => entries.length > 0);
}
