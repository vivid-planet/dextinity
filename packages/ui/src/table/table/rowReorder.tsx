import { createContext, type DragEvent, type HTMLAttributes, type ReactNode, useContext, useState } from "react";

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

export interface RowReorderContextValue {
    /** Whether the page handles moves, i.e. whether the table has `onRowMove`. */
    supported: boolean;
    /** Whether rows can be moved now. While the table is sorted, they can't. */
    enabled: boolean;
    /** The shown rows in their order. */
    rows: ReorderableRow[];
    draggedRowId: string | undefined;
    /** Set when a row's handle should take focus, e.g. after its row was moved with the keyboard, which moves it in the DOM. */
    focusHandleRowId: string | undefined;
    onHandleFocused: () => void;
    startDrag: (rowId: string) => void;
    endDrag: () => void;
    /** Moves a row to a position among the shown rows. */
    moveTo: (rowId: string, targetPosition: number) => void;
    announce: (message: string) => void;
}

export const RowReorderContext = createContext<RowReorderContextValue | undefined>(undefined);

export function useRowReorderContext() {
    return useContext(RowReorderContext);
}

function toIndexOf(fromIndex: number, insertionIndex: number) {
    return insertionIndex > fromIndex ? insertionIndex - 1 : insertionIndex;
}

type RowReorderRowProps = Pick<HTMLAttributes<HTMLTableRowElement>, "onDragOver" | "onDragLeave" | "onDrop"> & {
    "data-drop"?: "before" | "after";
    "data-dragging"?: "";
};

interface UseRowReorderOptions {
    sorted: boolean;
    rows: ReorderableRow[];
    onRowMove: ((move: TableRowMove) => void) | undefined;
}

/**
 * The state of moving rows by dragging or with the keyboard, shared by `Table` and the handles of `reorderColumn`.
 */
export function useRowReorder({ sorted, rows, onRowMove }: UseRowReorderOptions) {
    const supported = onRowMove != null;
    const enabled = supported && !sorted;
    const [draggedRowId, setDraggedRowId] = useState<string>();
    const [dropTarget, setDropTarget] = useState<DropTarget>();
    const [announcement, setAnnouncement] = useState("");
    const [focusHandleRowId, setFocusHandleRowId] = useState<string>();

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
        supported,
        enabled,
        rows,
        draggedRowId,
        focusHandleRowId,
        onHandleFocused: () => setFocusHandleRowId(undefined),
        startDrag: setDraggedRowId,
        endDrag,
        moveTo: (rowId, targetPosition) => {
            const target = rows[targetPosition];
            if (target != null) {
                move(rowId, target.index);
                setFocusHandleRowId(rowId);
            }
        },
        announce: (message) => setAnnouncement(message),
    };

    function getRowProps(row: ReorderableRow, rowProps: RowReorderRowProps | undefined): RowReorderRowProps {
        if (!enabled) {
            return {};
        }
        return {
            "data-drop": dropTarget?.rowId === row.id ? dropTarget.position : undefined,
            "data-dragging": draggedRowId === row.id ? "" : undefined,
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
            onDragLeave: (event: DragEvent<HTMLTableRowElement>) => {
                rowProps?.onDragLeave?.(event);
                const { currentTarget, relatedTarget } = event;
                // Another row sets its own line as soon as the pointer is over it
                const staysInRows = relatedTarget instanceof Node && currentTarget.parentElement?.contains(relatedTarget) === true;
                if (!staysInRows) {
                    setDropTarget(undefined);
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

    const liveRegion: ReactNode = supported ? (
        <span className={styles.announcement} aria-live="assertive" aria-atomic>
            {announcement}
        </span>
    ) : null;

    return { contextValue, getRowProps, liveRegion };
}
