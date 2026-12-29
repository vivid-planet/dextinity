import { type ClipboardEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from "react";

import { Button } from "../../../components/button/Button";
import { Dialog } from "../../../components/dialog/Dialog";
import { Field } from "../../../components/field/Field";
import { Icon } from "../../../components/icon/Icon";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Menu } from "../../../components/menu/Menu";
import { MenuCheckboxItem } from "../../../components/menu/MenuCheckboxItem";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuRadioGroup } from "../../../components/menu/MenuRadioGroup";
import { MenuRadioItem } from "../../../components/menu/MenuRadioItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { MenuSubmenu } from "../../../components/menu/MenuSubmenu";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";
import { plainText } from "./richText";
import { RichTextField } from "./RichTextField";
import {
    cellKey,
    cellText,
    columnSizes,
    type CopiedLine,
    copyLine,
    duplicateLine,
    insertLine,
    lineText,
    moveLine,
    parseCells,
    pasteCells,
    pasteLine,
    readTable,
    removeLine,
    setColumnSize,
    type TableAxis,
    type TableColumn,
    tableSummary,
    toggleHighlight,
    undoTableChange,
} from "./tableBlock";

interface TableFieldsProps {
    id: string;
    fields: Record<string, string>;
    onChange: (fields: Record<string, string>) => void;
    /** Changes several fields at once, with a toast to undo it. */
    onChangeUndoable: (fields: Record<string, string>, message: string) => void;
}

/** The copied row or column with its formatting, to paste it into any table. */
let copiedLine: CopiedLine | null = null;

const axisTexts = {
    row: { name: "Row", before: "above", after: "below", back: "up", forward: "down", backIcon: "arrow-up", forwardIcon: "arrow-down" },
    column: {
        name: "Column",
        before: "to the left",
        after: "to the right",
        back: "left",
        forward: "right",
        backIcon: "arrow-left",
        forwardIcon: "arrow-right",
    },
} as const;

function LineMenu({
    axis,
    index,
    fields,
    onChange,
    onInsert,
    onDelete,
}: Pick<TableFieldsProps, "fields" | "onChange"> & {
    axis: TableAxis;
    index: number;
    /** After adding a row or column at the index. */
    onInsert: (fields: Record<string, string>, axis: TableAxis, index: number) => void;
    onDelete: (axis: TableAxis, index: number) => void;
}) {
    const [open, setOpen] = useState(false);
    const [isSizeOpen, setIsSizeOpen] = useState(false);
    const texts = axisTexts[axis];
    const { columns, rows } = readTable(fields);
    const lines = axis === "row" ? rows : columns;
    const line = lines[index];
    const noun = texts.name.toLowerCase();
    const canPaste = copiedLine?.axis === axis;
    return (
        <Menu
            open={open}
            onOpenChange={setOpen}
            trigger={
                <button
                    type="button"
                    className={styles.tableLineButton}
                    // The arrow keys lead here from the cells
                    tabIndex={-1}
                    data-line={`${axis}.${index}`}
                    data-highlighted={line.highlighted ? "" : undefined}
                    aria-label={`${texts.name} ${index + 1}`}
                >
                    {index + 1}
                </button>
            }
        >
            <MenuCheckboxItem
                label="Highlight"
                closeOnClick
                checked={line.highlighted}
                onChange={() => onChange(toggleHighlight(fields, axis, line.id))}
            />
            {axis === "column" && (
                <MenuSubmenu label="Width" open={isSizeOpen} onOpenChange={setIsSizeOpen}>
                    <MenuRadioGroup
                        value={(line as TableColumn).size}
                        onChange={(value) => {
                            const size = columnSizes.find((candidate) => candidate.value === value);
                            if (size != null) {
                                onChange(setColumnSize(fields, line.id, size.value));
                            }
                        }}
                    >
                        {columnSizes.map(({ value, label }) => (
                            <MenuRadioItem key={value} value={value} label={label} />
                        ))}
                    </MenuRadioGroup>
                </MenuSubmenu>
            )}
            <MenuSeparator />
            <MenuItem
                label={`Insert ${noun} ${texts.before}`}
                icon={<Icon name="plus" />}
                onClick={() => onInsert(insertLine(fields, axis, index), axis, index)}
            />
            <MenuItem
                label={`Insert ${noun} ${texts.after}`}
                icon={<Icon name="plus" />}
                onClick={() => onInsert(insertLine(fields, axis, index + 1), axis, index + 1)}
            />
            <MenuSeparator />
            <MenuItem
                label={`Move ${texts.back}`}
                icon={<Icon name={texts.backIcon} />}
                disabled={index === 0}
                onClick={() => onChange(moveLine(fields, axis, index, index - 1))}
            />
            <MenuItem
                label={`Move ${texts.forward}`}
                icon={<Icon name={texts.forwardIcon} />}
                disabled={index === lines.length - 1}
                onClick={() => onChange(moveLine(fields, axis, index, index + 1))}
            />
            <MenuSeparator />
            <MenuItem
                label="Duplicate"
                icon={<Icon name="duplicate" />}
                onClick={() => onInsert(duplicateLine(fields, axis, line.id), axis, index + 1)}
            />
            <MenuItem
                label="Copy"
                icon={<Icon name="copy" />}
                onClick={() => {
                    copiedLine = copyLine(fields, axis, line.id);
                    // For other apps, which some browsers don't allow
                    navigator.clipboard?.writeText(lineText(copiedLine)).catch(() => undefined);
                }}
            />
            <MenuItem
                label={`Paste ${texts.after}`}
                icon={<Icon name="paste-add" />}
                disabled={!canPaste}
                disabledReason={`Copy a ${noun} first`}
                onClick={() => copiedLine != null && onInsert(pasteLine(fields, index + 1, copiedLine), axis, index + 1)}
            />
            <MenuSeparator />
            <MenuItem
                label="Delete"
                icon={<Icon name="trash" />}
                color="error"
                disabled={lines.length === 1}
                disabledReason={`A table has at least one ${noun}`}
                onClick={() => onDelete(axis, index)}
            />
        </Menu>
    );
}

/**
 * The cells as a compact grid with the editor of the selected one below. The arrow keys go from cell to cell, Enter goes on to the
 * editor, and copied cells of a spreadsheet are pasted from the selected cell on.
 */
function TableEditor({ id, fields, onChange, onChangeUndoable }: TableFieldsProps) {
    const { columns, rows } = readTable(fields);
    const [selected, setSelected] = useState<{ rowId: string; columnId: string } | null>(null);
    const gridRef = useRef<HTMLTableElement>(null);
    const editorRef = useRef<HTMLDivElement>(null);
    const hintId = useId();
    // The first cell stands in for a deleted one
    const rowIndex = Math.max(
        0,
        rows.findIndex((row) => row.id === selected?.rowId),
    );
    const columnIndex = Math.max(
        0,
        columns.findIndex((column) => column.id === selected?.columnId),
    );
    const selectedKey = cellKey(rows[rowIndex].id, columns[columnIndex].id);

    // A deleted row or column takes the focused button with it, and a new one can be out of view
    const afterRender = useRef<"focus" | "scroll" | null>(null);
    useEffect(() => {
        const cell = gridRef.current?.querySelector<HTMLElement>("[aria-selected='true']");
        if (afterRender.current === "focus") {
            cell?.focus();
        } else if (afterRender.current === "scroll") {
            cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
        afterRender.current = null;
    });

    /** Selects a cell, or goes to the number of a row or column with -1 for the other one. */
    function focusAt(nextRow: number, nextColumn: number) {
        const row = Math.min(rows.length - 1, nextRow);
        const column = Math.min(columns.length - 1, nextColumn);
        if (row < 0 && column < 0) {
            return;
        }
        const target = row < 0 ? `[data-line="column.${column}"]` : column < 0 ? `[data-line="row.${row}"]` : null;
        if (target == null) {
            setSelected({ rowId: rows[row].id, columnId: columns[column].id });
        }
        gridRef.current?.querySelector<HTMLElement>(target ?? `[data-cell="${cellKey(rows[row].id, columns[column].id)}"]`)?.focus();
    }

    /** Shows the first cell of a new row or column in the editor. */
    function insert(nextFields: Record<string, string>, axis: TableAxis, index: number) {
        const next = readTable(nextFields);
        setSelected({ rowId: next.rows[axis === "row" ? index : 0].id, columnId: next.columns[axis === "column" ? index : 0].id });
        afterRender.current = "scroll";
        onChange(nextFields);
    }

    function remove(axis: TableAxis, index: number) {
        const line = (axis === "row" ? rows : columns)[index];
        const next = removeLine(fields, axis, line.id);
        const left = readTable(next);
        const neighbor = (lines: { id: string }[]) => lines[Math.min(index, lines.length - 1)].id;
        setSelected({
            rowId: axis === "row" ? neighbor(left.rows) : rows[rowIndex].id,
            columnId: axis === "column" ? neighbor(left.columns) : columns[columnIndex].id,
        });
        afterRender.current = "focus";
        onChangeUndoable(next, `${axisTexts[axis].name} ${index + 1} deleted`);
    }

    function focusEditor() {
        const editor = editorRef.current?.querySelector<HTMLElement>("[contenteditable='true']");
        if (editor != null) {
            editor.focus();
            window.getSelection()?.selectAllChildren(editor);
            window.getSelection()?.collapseToEnd();
        }
    }

    /** Before the numbers' menus, which would open with an arrow key. */
    function onArrowKey(event: KeyboardEvent<HTMLElement>) {
        const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
        // The open menus are inside the grid for React only
        if (step == null || !(event.target instanceof HTMLElement) || !event.currentTarget.contains(event.target)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        const [axis, index] = event.target.dataset.line?.split(".") ?? [];
        const row = axis === "row" ? Number(index) : axis === "column" ? -1 : rowIndex;
        const column = axis === "column" ? Number(index) : axis === "row" ? -1 : columnIndex;
        focusAt(Math.max(-1, row + step[0]), Math.max(-1, column + step[1]));
    }

    function onCellKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            focusAt(rowIndex, event.key === "Home" ? 0 : columns.length - 1);
        } else if (event.key === "Enter" || event.key === "F2") {
            event.preventDefault();
            focusEditor();
        } else if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            empty("Cell emptied");
        } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            // The character goes on to the editor
            focusEditor();
        }
    }

    function empty(message: string) {
        if (plainText(fields[selectedKey]) !== "") {
            onChangeUndoable({ ...fields, [selectedKey]: "" }, message);
        }
    }

    function onCopy(event: ClipboardEvent<HTMLElement>) {
        event.preventDefault();
        event.clipboardData.setData("text/plain", cellText(fields[selectedKey]));
        if (event.type === "cut") {
            empty("Cell cut");
        }
    }

    function onPaste(event: ClipboardEvent<HTMLElement>) {
        const text = event.clipboardData.getData("text/plain");
        if (text !== "") {
            event.preventDefault();
            event.stopPropagation();
            const cells = parseCells(text);
            const count = cells.flat().length;
            onChangeUndoable(pasteCells(fields, rowIndex, columnIndex, cells), count === 1 ? "Cell pasted" : `${count} cells pasted`);
        }
    }

    const lineMenuProps = { fields, onChange, onInsert: insert, onDelete: remove };

    return (
        <div className={styles.tableEditor}>
            <div className={styles.tableGridArea}>
                <div className={styles.tableGridScroll}>
                    <table
                        onKeyDownCapture={onArrowKey}
                        ref={gridRef}
                        role="grid"
                        aria-label="Cells"
                        aria-describedby={hintId}
                        className={styles.tableGrid}
                    >
                        <thead>
                            <tr>
                                <td />
                                {columns.map((column, index) => (
                                    <th key={column.id} scope="col" data-size={column.size}>
                                        <LineMenu axis="column" index={index} {...lineMenuProps} />
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row, index) => (
                                <tr key={row.id}>
                                    <th scope="row">
                                        <LineMenu axis="row" index={index} {...lineMenuProps} />
                                    </th>
                                    {columns.map((column) => {
                                        const key = cellKey(row.id, column.id);
                                        const isSelected = key === selectedKey;
                                        return (
                                            <td
                                                key={column.id}
                                                data-cell={key}
                                                tabIndex={isSelected ? 0 : -1}
                                                aria-selected={isSelected}
                                                data-highlighted={row.highlighted || column.highlighted ? "" : undefined}
                                                onFocus={() => setSelected({ rowId: row.id, columnId: column.id })}
                                                onDoubleClick={focusEditor}
                                                onKeyDown={onCellKeyDown}
                                                onCopy={onCopy}
                                                onCut={onCopy}
                                                onPaste={onPaste}
                                            >
                                                <span>{plainText(fields[key])}</span>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <Tooltip content="Add column">
                    <button
                        type="button"
                        className={styles.tableAdd}
                        data-axis="column"
                        aria-label="Add column"
                        onClick={() => insert(insertLine(fields, "column", columns.length), "column", columns.length)}
                    >
                        <Icon name="plus" />
                    </button>
                </Tooltip>
                <Tooltip content="Add row">
                    <button
                        type="button"
                        className={styles.tableAdd}
                        data-axis="row"
                        aria-label="Add row"
                        onClick={() => insert(insertLine(fields, "row", rows.length), "row", rows.length)}
                    >
                        <Icon name="plus" />
                    </button>
                </Tooltip>
            </div>
            <p id={hintId} className={styles.insertionHint}>
                Tip: type or press Enter to edit the cell, or paste cells copied from a spreadsheet. The numbers open the actions of a row or column.
            </p>
            <div
                ref={editorRef}
                onPasteCapture={(event) => {
                    const isRange =
                        event.clipboardData.getData("text/plain").includes("\t") || /<table/i.test(event.clipboardData.getData("text/html"));
                    if (isRange) {
                        onPaste(event);
                    }
                }}
                onKeyDown={(event) => {
                    const isInText = event.target instanceof HTMLElement && event.target.isContentEditable;
                    // The editor always prevents the default of Escape
                    if (event.key === "Escape" && isInText) {
                        event.preventDefault();
                        event.stopPropagation();
                        focusAt(rowIndex, columnIndex);
                    }
                }}
            >
                <Field label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`} layout="stacked">
                    <RichTextField
                        key={selectedKey}
                        name={`${id}-${selectedKey}`}
                        variant="cell"
                        value={fields[selectedKey] ?? ""}
                        onChange={(html) => onChange({ ...fields, [selectedKey]: html })}
                    />
                </Field>
            </div>
        </div>
    );
}

/** The table with more room. Undoing is in the dialog, as the page's toasts lie behind it. */
function TableDialog({ onClose, ...props }: TableFieldsProps & { onClose: () => void }) {
    const [lastChange, setLastChange] = useState<{ before: Record<string, string>; after: Record<string, string>; message: string } | null>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    return (
        <Dialog
            open
            size="large"
            title="Table"
            onOpenChange={(open) => !open && onClose()}
            footer={
                <>
                    {lastChange != null && (
                        <>
                            <span role="status">{lastChange.message}</span>
                            <Button
                                variant="outlined"
                                color="secondary"
                                onClick={() => {
                                    props.onChange(undoTableChange(props.fields, lastChange.before, lastChange.after));
                                    setLastChange(null);
                                    // The button disappears
                                    contentRef.current?.querySelector<HTMLElement>("[role='grid'] [aria-selected='true']")?.focus();
                                }}
                            >
                                Undo
                            </Button>
                        </>
                    )}
                    <Button onClick={onClose}>Done</Button>
                </>
            }
        >
            <div ref={contentRef}>
                <TableEditor
                    {...props}
                    id={`${props.id}-large`}
                    onChangeUndoable={(after, message) => {
                        setLastChange({ before: props.fields, after, message });
                        props.onChange(after);
                    }}
                />
            </div>
        </Dialog>
    );
}

/** The table's rows, columns, and cells, also in a dialog with more room. */
export function TableBlockFields(props: TableFieldsProps) {
    const [isLarge, setIsLarge] = useState(false);
    return (
        <div className={styles.tableField} role="group" aria-label="Table">
            <div className={styles.tableHead}>
                <span>{tableSummary(props.fields)}</span>
                <Tooltip content="Edit in a larger window">
                    <IconButton
                        variant="text"
                        color="secondary"
                        size="small"
                        aria-label="Edit in a larger window"
                        aria-haspopup="dialog"
                        onClick={() => setIsLarge(true)}
                    >
                        <Icon name="maximize" />
                    </IconButton>
                </Tooltip>
            </div>
            <TableEditor {...props} />
            {isLarge && <TableDialog {...props} onClose={() => setIsLarge(false)} />}
        </div>
    );
}
