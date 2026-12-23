import { type DragEvent, type KeyboardEvent, useEffect, useId, useRef } from "react";

import { Icon } from "../../components/icon/Icon";
import { Tooltip } from "../../components/tooltip/Tooltip";
import type { ReorderColumnLabels } from "./reorderColumn";
import { useRowReorderContext } from "./rowReorder";
import styles from "./RowReorderHandle.module.scss";

interface RowReorderHandleProps {
    rowId: string;
    name: string;
    labels: ReorderColumnLabels;
}

/**
 * The grip of a row in the column of `reorderColumn`: drag it, or move the row with the arrow keys on it.
 */
export function RowReorderHandle({ rowId, name, labels }: RowReorderHandleProps) {
    const context = useRowReorderContext();
    const ref = useRef<HTMLButtonElement>(null);
    const descriptionId = useId();
    const focusHandle = context?.focusHandleRowId === rowId;
    const onHandleFocused = context?.onHandleFocused;

    useEffect(() => {
        if (focusHandle) {
            ref.current?.focus();
            onHandleFocused?.();
        }
    }, [focusHandle, onHandleFocused]);

    if (context == null || (!context.enabled && !context.sorted)) {
        return null;
    }
    const { enabled, rows } = context;

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!enabled) {
            return;
        }
        const position = rows.findIndex((row) => row.id === rowId);
        const targets: Record<string, number> = {
            ArrowUp: position - 1,
            ArrowDown: position + 1,
            Home: 0,
            End: rows.length - 1,
        };
        const target = targets[event.key];
        if (target == null) {
            return;
        }
        event.preventDefault();
        if (target === position || target < 0 || target >= rows.length) {
            return;
        }
        context.moveTo(rowId, target);
        context.announce(labels.moved(name, target + 1, rows.length));
    };

    return (
        <>
            <Tooltip content={enabled ? labels.move(name) : labels.sorted}>
                <button
                    ref={ref}
                    type="button"
                    className={styles.root}
                    aria-label={labels.move(name)}
                    aria-disabled={enabled ? undefined : true}
                    aria-describedby={enabled ? undefined : descriptionId}
                    aria-keyshortcuts={enabled ? "ArrowUp ArrowDown Home End" : undefined}
                    draggable={enabled}
                    onKeyDown={handleKeyDown}
                    onDragStart={(event: DragEvent<HTMLButtonElement>) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", name);
                        const row = event.currentTarget.closest("tr");
                        if (row != null) {
                            event.dataTransfer.setDragImage(row, 24, 24);
                        }
                        context.startDrag(rowId);
                    }}
                    onDragEnd={() => context.endDrag()}
                >
                    <Icon name="grip" />
                </button>
            </Tooltip>
            {!enabled && (
                <span id={descriptionId} hidden>
                    {labels.sorted}
                </span>
            )}
        </>
    );
}
