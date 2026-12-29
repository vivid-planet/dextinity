import { type ClipboardEvent, type KeyboardEvent, useId, useRef, useState } from "react";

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
    onChangeUndoable,
}: Omit<TableFieldsProps, "id"> & {
    axis: TableAxis;
    index: number;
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
                onClick={() => onChange(insertLine(fields, axis, index))}
            />
            <MenuItem
                label={`Insert ${noun} ${texts.after}`}
                icon={<Icon name="plus" />}
                onClick={() => onChange(insertLine(fields, axis, index + 1))}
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
            <MenuItem label="Duplicate" icon={<Icon name="duplicate" />} onClick={() => onChange(duplicateLine(fields, axis, line.id))} />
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
                onClick={() => copiedLine != null && onChange(pasteLine(fields, index + 1, copiedLine))}
            />
            <MenuSeparator />
            <MenuItem
                label="Delete"
                icon={<Icon name="trash" />}
                color="error"
                disabled={lines.length === 1}
                disabledReason={`A table has at least one ${noun}`}
                onClick={() => onChangeUndoable(removeLine(fields, axis, line.id), `${texts.name} ${index + 1} deleted`)}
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

    function select(nextRow: number, nextColumn: number) {
        const row = rows[Math.min(rows.length - 1, Math.max(0, nextRow))];
        const column = columns[Math.min(columns.length - 1, Math.max(0, nextColumn))];
        setSelected({ rowId: row.id, columnId: column.id });
        gridRef.current?.querySelector<HTMLElement>(`[data-cell="${cellKey(row.id, column.id)}"]`)?.focus();
    }

    function onKeyDown(event: KeyboardEvent<HTMLElement>) {
        const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
        if (step != null) {
            event.preventDefault();
            select(rowIndex + step[0], columnIndex + step[1]);
        } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            select(rowIndex, event.key === "Home" ? 0 : columns.length - 1);
        } else if (event.key === "Enter" || event.key === "F2") {
            event.preventDefault();
            editorRef.current?.querySelector<HTMLElement>("[contenteditable='true']")?.focus();
        } else if ((event.key === "Delete" || event.key === "Backspace") && plainText(fields[selectedKey]) !== "") {
            event.preventDefault();
            onChangeUndoable({ ...fields, [selectedKey]: "" }, "Cell emptied");
        }
    }

    function onPaste(event: ClipboardEvent<HTMLElement>) {
        const text = event.clipboardData.getData("text/plain");
        if (text !== "") {
            event.preventDefault();
            const cells = parseCells(text);
            const count = cells.flat().length;
            onChangeUndoable(pasteCells(fields, rowIndex, columnIndex, cells), count === 1 ? "Cell pasted" : `${count} cells pasted`);
        }
    }

    return (
        <div className={styles.tableEditor}>
            <div className={styles.tableGridArea}>
                <div className={styles.tableGridScroll}>
                    <table ref={gridRef} role="grid" aria-label="Cells" aria-describedby={hintId} className={styles.tableGrid}>
                        <thead>
                            <tr>
                                <td />
                                {columns.map((column, index) => (
                                    <th key={column.id} scope="col" data-size={column.size}>
                                        <LineMenu
                                            axis="column"
                                            index={index}
                                            fields={fields}
                                            onChange={onChange}
                                            onChangeUndoable={onChangeUndoable}
                                        />
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody onKeyDown={onKeyDown} onPaste={onPaste}>
                            {rows.map((row, index) => (
                                <tr key={row.id}>
                                    <th scope="row" onKeyDown={(event) => event.stopPropagation()}>
                                        <LineMenu axis="row" index={index} fields={fields} onChange={onChange} onChangeUndoable={onChangeUndoable} />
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
                                                onDoubleClick={() =>
                                                    editorRef.current?.querySelector<HTMLElement>("[contenteditable='true']")?.focus()
                                                }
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
                        onClick={() => onChange(insertLine(fields, "column", columns.length))}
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
                        onClick={() => onChange(insertLine(fields, "row", rows.length))}
                    >
                        <Icon name="plus" />
                    </button>
                </Tooltip>
            </div>
            <p id={hintId} className={styles.insertionHint}>
                Tip: copy cells in a spreadsheet and paste them here. The numbers open the actions of a row or column.
            </p>
            <div ref={editorRef}>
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
            {isLarge && (
                <Dialog
                    open
                    size="large"
                    title="Table"
                    onOpenChange={(open) => !open && setIsLarge(false)}
                    footer={<Button onClick={() => setIsLarge(false)}>Done</Button>}
                >
                    <TableEditor {...props} id={`${props.id}-large`} />
                </Dialog>
            )}
        </div>
    );
}
