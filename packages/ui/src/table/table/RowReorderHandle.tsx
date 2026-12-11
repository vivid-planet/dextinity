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
 * The grip of a row in the column of `reorderColumn`: drag it, or press Space on it and move the row with the arrow keys.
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
    const { enabled, rows, pickedUp } = context;
    const count = rows.length;
    const isPickedUp = pickedUp?.rowId === rowId;

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!enabled) {
            return;
        }
        if (!isPickedUp) {
            if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                const position = rows.findIndex((row) => row.id === rowId);
                context.pickUp(rowId);
                context.announce(labels.pickedUp(name, position + 1, count));
            }
            return;
        }
        const targets: Record<string, number> = {
            ArrowUp: pickedUp.targetPosition - 1,
            ArrowDown: pickedUp.targetPosition + 1,
            Home: 0,
            End: count - 1,
        };
        const target = targets[event.key];
        if (target != null) {
            event.preventDefault();
            const clamped = Math.max(0, Math.min(count - 1, target));
            context.moveTo(clamped);
            context.announce(labels.moved(name, clamped + 1, count));
        } else if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            context.drop();
            context.announce(labels.dropped(name, pickedUp.targetPosition + 1, count));
        } else if (event.key === "Escape") {
            // Escape only puts the row back; it must not also close a dialog the table sits in
            event.preventDefault();
            event.stopPropagation();
            context.cancel();
            context.announce(labels.canceled(name));
        }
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
                    aria-pressed={enabled ? isPickedUp : undefined}
                    aria-keyshortcuts={enabled ? (isPickedUp ? "ArrowUp ArrowDown Home End Space Enter Escape" : "Space Enter") : undefined}
                    data-pickedup={isPickedUp ? "" : undefined}
                    draggable={enabled}
                    onKeyDown={handleKeyDown}
                    onBlur={() => {
                        if (isPickedUp) {
                            context.cancel();
                            context.announce(labels.canceled(name));
                        }
                    }}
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
