import { describe, expect, it } from "vitest";

import { plainText } from "../cmsPrototype/richText";
import {
    cellKeys,
    copyLine,
    createTable,
    createTableFields,
    duplicateLine,
    insertLine,
    isTableEmpty,
    lineText,
    moveLine,
    parseCells,
    pasteCells,
    pasteLine,
    readTable,
    removeLine,
    tableRecords,
    tableTitle,
    undoTableChange,
    withoutUnusedCells,
} from "../cmsPrototype/tableBlock";

const table = () =>
    createTable([
        ["", "Free", "Pro"],
        ["Users", "3", "50"],
    ]);

function texts(fields: Record<string, string>) {
    const { columns } = readTable(fields);
    const all = cellKeys(fields).map((key) => plainText(fields[key]));
    return Array.from({ length: all.length / columns.length }, (_, row) => all.slice(row * columns.length, (row + 1) * columns.length));
}

describe("table lines", () => {
    it("inserts, moves, and duplicates rows and columns with their texts", () => {
        const fields = table();
        const { columns, rows } = readTable(fields);
        expect(texts(insertLine(fields, "row", 1))).toEqual([
            ["", "Free", "Pro"],
            ["", "", ""],
            ["Users", "3", "50"],
        ]);
        expect(texts(moveLine(fields, "column", 2, 1))).toEqual([
            ["", "Pro", "Free"],
            ["Users", "50", "3"],
        ]);
        expect(texts(duplicateLine(fields, "column", columns[1].id))[1]).toEqual(["Users", "3", "3", "50"]);
        expect(readTable(duplicateLine(fields, "row", rows[0].id)).rows.map(({ highlighted }) => highlighted)).toEqual([true, true, false]);
    });

    it("keeps the texts of a deleted row for undoing until the page is saved", () => {
        const fields = table();
        const { rows } = readTable(fields);
        const removed = removeLine(fields, "row", rows[1].id);
        expect(texts(removed)).toEqual([["", "Free", "Pro"]]);
        expect(texts({ ...removed, rows: fields.rows })).toEqual(texts(fields));
        expect(Object.keys(withoutUnusedCells(removed)).filter((key) => key.startsWith("cell."))).toHaveLength(3);
    });

    it("keeps the last row", () => {
        const fields = createTable([["Only"]]);
        expect(texts(removeLine(fields, "row", readTable(fields).rows[0].id))).toEqual([["Only"]]);
    });

    it("pastes a copied row into a table with other columns", () => {
        const fields = table();
        const copied = copyLine(fields, "row", readTable(fields).rows[1].id);
        expect(texts(pasteLine(createTable([["a", "b"]]), 1, copied))).toEqual([
            ["a", "b"],
            ["Users", "3"],
        ]);
    });
});

describe("undoTableChange", () => {
    it("brings a deleted row back and keeps the rows added since", () => {
        const before = table();
        const after = removeLine(before, "row", readTable(before).rows[0].id);
        const added = insertLine(after, "row", 1);
        const key = cellKeys(added)[3];
        const undone = undoTableChange({ ...added, [key]: "<p>New</p>" }, before, after);
        expect(texts(undone)).toEqual([
            ["", "Free", "Pro"],
            ["Users", "3", "50"],
            ["New", "", ""],
        ]);
    });

    it("brings back the texts of a deleted row that saving dropped", () => {
        const before = table();
        const after = removeLine(before, "row", readTable(before).rows[1].id);
        expect(texts(undoTableChange(withoutUnusedCells(after), before, after))).toEqual(texts(before));
    });

    it("leaves nothing of pasted cells", () => {
        const before = table();
        const after = pasteCells(before, 1, 2, [["1", "2"]]);
        expect(undoTableChange(after, before, after)).toEqual(before);
    });
});

describe("cells of a spreadsheet", () => {
    it("reads quoted cells with tabs, line breaks, and quotes", () => {
        expect(parseCells('a\tb\r\n"two\nlines"\t"say ""hi"""\r\n')).toEqual([
            ["a", "b"],
            ["two\nlines", 'say "hi"'],
        ]);
        expect(parseCells('5" pipe\tx')).toEqual([['5" pipe', "x"]]);
        expect(parseCells('"Best" of\t"the year\n\tc\t')).toEqual([
            ['"Best" of', '"the year'],
            ["", "c", ""],
        ]);
    });

    it("fills the cells from the selected one on and grows the table", () => {
        const pasted = pasteCells(table(), 1, 2, [
            ["1", "2"],
            ["3", "4"],
        ]);
        expect(texts(pasted)).toEqual([
            ["", "Free", "Pro", ""],
            ["Users", "3", "1", "2"],
            ["", "", "3", "4"],
        ]);
    });

    it("copies a row for a spreadsheet", () => {
        const fields = createTable([["a", 'say "hi"']]);
        expect(lineText(copyLine(fields, "row", readTable(fields).rows[0].id))).toBe('a\t"say ""hi"""');
    });
});

describe("what a table shows", () => {
    it("is empty without texts", () => {
        expect(isTableEmpty(createTableFields())).toBe(true);
        expect(isTableEmpty(table())).toBe(false);
        expect(tableTitle(createTableFields())).toBeUndefined();
        expect(tableTitle(table())).toBe("Free · Pro");
    });

    it("lists a small screen's records by row or column", () => {
        const fields = table();
        const read = (by: "row" | "column") =>
            tableRecords(fields, by).map(({ entries }) =>
                entries.map(({ label, value }) => [plainText(fields[label.key]), plainText(fields[value.key])]),
            );
        expect(read("row")).toEqual([
            [
                ["", "Users"],
                ["Free", "3"],
                ["Pro", "50"],
            ],
        ]);
        expect(read("column")).toEqual([
            [
                ["", "Free"],
                ["Users", "3"],
            ],
            [
                ["", "Pro"],
                ["Users", "50"],
            ],
        ]);
    });
});
