import type { RowData, Table as TanStackTable, TableFeatures } from "@tanstack/react-table";
import { createContext, type DragEvent, type HTMLAttributes, type ReactNode, useContext, useEffect, useState } from "react";

import styles from "./Table.module.scss";

/**
 * A row moved by `reorderColumn`. The indexes count the rows of `data`, so the page moves the item in its own array:
 *
 * ```tsx
 * const next = [...items];
 * next.splice(toIndex, 0, ...next.splice(fromIndex, 1));
 * ```
 */
export interface TableRowMove {
    /** The id of the moved row, from `getRowId`. */
    rowId: string;
    /** The row's index in `data` before the move. */
    fromIndex: number;
    /** The row's index in `data` after the move. */
    toIndex: number;
}

interface ReorderableRow {
    id: string;
    index: number;
}

interface DropTarget {
    rowId: string;
    position: "before" | "after";
}

interface PickedUpRow {
    rowId: string;
    targetPosition: number;
}

export interface RowReorderContextValue {
    /** Whether the page handles moves and the table isn't sorted. */
    enabled: boolean;
    sorted: boolean;
    /** The shown rows in their order. */
    rows: ReorderableRow[];
    draggedRowId: string | undefined;
    pickedUp: PickedUpRow | undefined;
    /** Set when a row's handle should take focus, e.g. after its row was dropped with the keyboard and moved in the DOM. */
    focusHandleRowId: string | undefined;
    onHandleFocused: () => void;
    startDrag: (rowId: string) => void;
    endDrag: () => void;
    pickUp: (rowId: string) => void;
    moveTo: (targetPosition: number) => void;
    drop: () => void;
    cancel: () => void;
    announce: (message: string) => void;
}

export const RowReorderContext = createContext<RowReorderContextValue | undefined>(undefined);

export function useRowReorderContext() {
    return useContext(RowReorderContext);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isSorted(table: object) {
    const atom = "atoms" in table && isRecord(table.atoms) ? table.atoms.sorting : undefined;
    const sorting: unknown = isRecord(atom) && typeof atom.get === "function" ? atom.get() : undefined;
    return Array.isArray(sorting) && sorting.length > 0;
}

function toIndexOf(fromIndex: number, insertionIndex: number) {
    return insertionIndex > fromIndex ? insertionIndex - 1 : insertionIndex;
}

type RowReorderRowProps = Pick<HTMLAttributes<HTMLTableRowElement>, "onDragOver" | "onDrop"> & {
    "data-drop"?: "before" | "after";
    "data-dragging"?: "";
};

interface UseRowReorderOptions<TFeatures extends TableFeatures, TData extends RowData> {
    table: TanStackTable<TFeatures, TData>;
    rows: ReorderableRow[];
    onRowMove: ((move: TableRowMove) => void) | undefined;
}

/**
 * The state of moving rows by dragging or with the keyboard, shared by `Table` and the handles of `reorderColumn`.
 */
export function useRowReorder<TFeatures extends TableFeatures, TData extends RowData>({
    table,
    rows,
    onRowMove,
}: UseRowReorderOptions<TFeatures, TData>) {
    const sorted = isSorted(table);
    const enabled = onRowMove != null && !sorted;
    const [draggedRowId, setDraggedRowId] = useState<string>();
    const [dropTarget, setDropTarget] = useState<DropTarget>();
    const [pickedUp, setPickedUp] = useState<PickedUpRow>();
    const [announcement, setAnnouncement] = useState("");
    const [focusHandleRowId, setFocusHandleRowId] = useState<string>();

    const pickedUpGone = pickedUp != null && (!enabled || !rows.some((row) => row.id === pickedUp.rowId));
    useEffect(() => {
        if (pickedUpGone) {
            setPickedUp(undefined);
        }
    }, [pickedUpGone]);

    const move = (rowId: string, toIndex: number) => {
        const row = rows.find((candidate) => candidate.id === rowId);
        if (row != null && toIndex !== row.index) {
            onRowMove?.({ rowId, fromIndex: row.index, toIndex });
        }
    };

    const endDrag = () => {
        setDraggedRowId(undefined);
        setDropTarget(undefined);
    };

    const contextValue: RowReorderContextValue = {
        enabled,
        sorted,
        rows,
        draggedRowId,
        pickedUp: pickedUpGone ? undefined : pickedUp,
        focusHandleRowId,
        onHandleFocused: () => setFocusHandleRowId(undefined),
        startDrag: (rowId) => {
            setPickedUp(undefined);
            setDraggedRowId(rowId);
        },
        endDrag,
        pickUp: (rowId) => {
            const position = rows.findIndex((row) => row.id === rowId);
            if (enabled && position !== -1) {
                setPickedUp({ rowId, targetPosition: position });
            }
        },
        moveTo: (targetPosition) => {
            setPickedUp((previous) =>
                previous != null ? { ...previous, targetPosition: Math.max(0, Math.min(rows.length - 1, targetPosition)) } : previous,
            );
        },
        drop: () => {
            if (pickedUp != null) {
                const target = rows[pickedUp.targetPosition];
                if (target != null) {
                    move(pickedUp.rowId, target.index);
                    setFocusHandleRowId(pickedUp.rowId);
                }
            }
            setPickedUp(undefined);
        },
        cancel: () => setPickedUp(undefined),
        announce: (message) => setAnnouncement(message),
    };

    function keyboardDropOf(rowId: string): DropTarget["position"] | undefined {
        if (pickedUp == null || pickedUpGone) {
            return undefined;
        }
        const origin = rows.findIndex((row) => row.id === pickedUp.rowId);
        if (rows[pickedUp.targetPosition]?.id !== rowId || origin === pickedUp.targetPosition) {
            return undefined;
        }
        return pickedUp.targetPosition > origin ? "after" : "before";
    }

    function getRowProps(row: ReorderableRow, rowProps: RowReorderRowProps | undefined): RowReorderRowProps {
        if (!enabled) {
            return {};
        }
        const pointerDrop = dropTarget?.rowId === row.id ? dropTarget.position : undefined;
        const lifted = draggedRowId === row.id || (pickedUp != null && !pickedUpGone && pickedUp.rowId === row.id);
        return {
            "data-drop": pointerDrop ?? keyboardDropOf(row.id),
            "data-dragging": lifted ? "" : undefined,
            onDragOver: (event: DragEvent<HTMLTableRowElement>) => {
                rowProps?.onDragOver?.(event);
                const dragged = rows.find((candidate) => candidate.id === draggedRowId);
                // A drag that didn't start at a handle of this table, e.g. a file, is left to others
                if (dragged == null) {
                    return;
                }
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                const rect = event.currentTarget.getBoundingClientRect();
                const position: DropTarget["position"] = event.clientY - rect.top < rect.height / 2 ? "before" : "after";
                const insertionIndex = row.index + (position === "after" ? 1 : 0);
                const next = toIndexOf(dragged.index, insertionIndex) === dragged.index ? undefined : { rowId: row.id, position };
                if (next?.rowId !== dropTarget?.rowId || next?.position !== dropTarget?.position) {
                    setDropTarget(next);
                }
            },
            onDrop: (event: DragEvent<HTMLTableRowElement>) => {
                rowProps?.onDrop?.(event);
                if (draggedRowId == null) {
                    return;
                }
                event.preventDefault();
                const dragged = rows.find((candidate) => candidate.id === draggedRowId);
                const target = rows.find((candidate) => candidate.id === dropTarget?.rowId);
                if (dragged != null && target != null && dropTarget != null) {
                    move(dragged.id, toIndexOf(dragged.index, target.index + (dropTarget.position === "after" ? 1 : 0)));
                }
                endDrag();
            },
        };
    }

    const liveRegion: ReactNode =
        onRowMove != null ? (
            <span className={styles.announcement} aria-live="assertive" aria-atomic>
                {announcement}
            </span>
        ) : null;

    return { contextValue, getRowProps, liveRegion };
}
