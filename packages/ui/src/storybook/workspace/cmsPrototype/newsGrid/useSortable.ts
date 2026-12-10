import { type DragEvent, type KeyboardEvent, useState } from "react";

function moveItem<Id>(ids: Id[], id: Id, toIndex: number) {
    const next = ids.filter((candidate) => candidate !== id);
    next.splice(toIndex, 0, id);
    return next;
}

/**
 * Reorders a list by dragging its items, or with the arrow keys on an item's handle. The announcement tells screen readers where a
 * moved item ended up; render it in a live region.
 */
export function useSortable<Id extends string>({
    ids,
    onReorder,
    getLabel,
}: {
    ids: Id[];
    onReorder: (ids: Id[]) => void;
    getLabel: (id: Id) => string;
}) {
    const [draggedId, setDraggedId] = useState<Id | null>(null);
    const [dropIndex, setDropIndex] = useState<number | null>(null);
    const [announcement, setAnnouncement] = useState("");

    function move(id: Id, toIndex: number) {
        const index = Math.max(0, Math.min(ids.length - 1, toIndex));
        if (index === ids.indexOf(id)) {
            return;
        }
        onReorder(moveItem(ids, id, index));
        setAnnouncement(`${getLabel(id)} moved to position ${index + 1} of ${ids.length}`);
    }

    function endDrag() {
        setDraggedId(null);
        setDropIndex(null);
    }

    function getItemProps(id: Id) {
        const index = ids.indexOf(id);
        const dropBefore = dropIndex === index && draggedId !== id;
        const dropAfter = dropIndex === ids.length && index === ids.length - 1 && draggedId !== id;
        return {
            draggable: true,
            "data-dragging": draggedId === id ? "" : undefined,
            "data-drop": dropBefore ? "before" : dropAfter ? "after" : undefined,
            onDragStart: (event: DragEvent<HTMLElement>) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", getLabel(id));
                setDraggedId(id);
            },
            onDragOver: (event: DragEvent<HTMLElement>) => {
                if (draggedId == null) {
                    return;
                }
                event.preventDefault();
                const rect = event.currentTarget.getBoundingClientRect();
                setDropIndex(event.clientY > rect.top + rect.height / 2 ? index + 1 : index);
            },
            onDrop: (event: DragEvent<HTMLElement>) => {
                event.preventDefault();
                if (draggedId != null && dropIndex != null) {
                    const from = ids.indexOf(draggedId);
                    move(draggedId, dropIndex > from ? dropIndex - 1 : dropIndex);
                }
                endDrag();
            },
            onDragEnd: endDrag,
        };
    }

    function getHandleProps(id: Id) {
        return {
            "aria-label": `Move ${getLabel(id)}`,
            "aria-description": "Drag, or use the up and down arrow keys",
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                const delta = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                if (delta !== 0) {
                    event.preventDefault();
                    move(id, ids.indexOf(id) + delta);
                }
            },
        };
    }

    return { getItemProps, getHandleProps, announcement };
}
