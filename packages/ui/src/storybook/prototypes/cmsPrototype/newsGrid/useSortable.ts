import { type DragEvent, type KeyboardEvent, useRef, useState } from "react";

type Drop = { list: "shown"; index: number } | { list: "hidden" };

/**
 * Arranges the items of two lists: the shown ones in their order, and the hidden ones, which have no order of their own. Items move by
 * dragging, within the shown list and between the lists, or with the arrow keys on an item's handle: down from the last shown item
 * hides it, up from the first hidden item shows it at the end. The announcement tells screen readers where a moved item ended up;
 * render it in a live region.
 */
export function useSortable<Id extends string>({
    ids,
    hiddenIds = [],
    onReorder,
    getLabel,
    canHide = () => true,
    axis = "vertical",
}: {
    /** The shown items, in their order. */
    ids: Id[];
    /** The hidden items, in the order they're listed. */
    hiddenIds?: Id[];
    /** Called with the shown items after a move; an item missing from them is hidden. */
    onReorder: (ids: Id[]) => void;
    getLabel: (id: Id) => string;
    canHide?: (id: Id) => boolean;
    /** The direction the shown items run in, e.g. "horizontal" for the columns of a table header. */
    axis?: "vertical" | "horizontal";
}) {
    const [draggedId, setDraggedId] = useState<Id | null>(null);
    const [drop, setDrop] = useState<Drop | null>(null);
    const [announcement, setAnnouncement] = useState("");
    // An item that moves between the lists is a new element, so its handle takes the focus back when it mounts
    const focusAfterMoveRef = useRef<Id | null>(null);

    function show(id: Id, toIndex: number) {
        const rest = ids.filter((candidate) => candidate !== id);
        const index = Math.max(0, Math.min(rest.length, toIndex));
        if (ids.indexOf(id) === index) {
            return;
        }
        onReorder([...rest.slice(0, index), id, ...rest.slice(index)]);
        setAnnouncement(`${getLabel(id)} ${ids.includes(id) ? "moved" : "shown"} at position ${index + 1} of ${rest.length + 1}`);
    }

    function hide(id: Id) {
        if (!ids.includes(id) || !canHide(id)) {
            return;
        }
        onReorder(ids.filter((candidate) => candidate !== id));
        setAnnouncement(`${getLabel(id)} hidden`);
    }

    function endDrag() {
        setDraggedId(null);
        setDrop(null);
    }

    function commitDrop(event: DragEvent<HTMLElement>) {
        event.preventDefault();
        if (draggedId != null && drop != null) {
            if (drop.list === "hidden") {
                hide(draggedId);
            } else {
                const from = ids.indexOf(draggedId);
                show(draggedId, from !== -1 && drop.index > from ? drop.index - 1 : drop.index);
            }
        }
        endDrag();
    }

    function acceptsHidden() {
        return draggedId != null && ids.includes(draggedId) && canHide(draggedId);
    }

    function getItemProps(id: Id) {
        const shownIndex = ids.indexOf(id);
        const isShown = shownIndex !== -1;
        const dropBefore = isShown && drop?.list === "shown" && drop.index === shownIndex && draggedId !== id;
        const dropAfter = isShown && drop?.list === "shown" && drop.index === ids.length && shownIndex === ids.length - 1 && draggedId !== id;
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
                event.stopPropagation();
                if (isShown) {
                    event.preventDefault();
                    const rect = event.currentTarget.getBoundingClientRect();
                    const pastMiddle =
                        axis === "horizontal" ? event.clientX > rect.left + rect.width / 2 : event.clientY > rect.top + rect.height / 2;
                    setDrop({ list: "shown", index: pastMiddle ? shownIndex + 1 : shownIndex });
                } else if (acceptsHidden()) {
                    event.preventDefault();
                    setDrop({ list: "hidden" });
                } else {
                    setDrop(null);
                }
            },
            onDrop: commitDrop,
            onDragEnd: endDrag,
        };
    }

    /** Props for the element around a list, so an item can also be dropped on its title, its gaps, or when it's empty. */
    function getListProps(list: "shown" | "hidden") {
        const isTarget = list === "hidden" ? drop?.list === "hidden" : drop?.list === "shown" && draggedId != null && !ids.includes(draggedId);
        return {
            "data-drop-target": isTarget ? "" : undefined,
            onDragOver: (event: DragEvent<HTMLElement>) => {
                if (draggedId == null) {
                    return;
                }
                if (list === "shown") {
                    event.preventDefault();
                    setDrop({ list: "shown", index: ids.length });
                } else if (acceptsHidden()) {
                    event.preventDefault();
                    setDrop({ list: "hidden" });
                }
            },
            onDragLeave: (event: DragEvent<HTMLElement>) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDrop(null);
                }
            },
            onDrop: commitDrop,
        };
    }

    function getHandleProps(id: Id) {
        return {
            ref: (element: HTMLElement | null) => {
                if (element != null && focusAfterMoveRef.current === id) {
                    focusAfterMoveRef.current = null;
                    element.focus();
                }
            },
            "aria-label": `Move ${getLabel(id)}`,
            "aria-description": ids.includes(id)
                ? "Drag, or use the up and down arrow keys. Down from the last one hides it."
                : "Drag into the list above, or press the up arrow key on the first one to show it.",
            onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
                const [backKey, forwardKey] = axis === "horizontal" ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
                const delta = event.key === backKey ? -1 : event.key === forwardKey ? 1 : 0;
                if (delta === 0) {
                    return;
                }
                event.preventDefault();
                const index = ids.indexOf(id);
                if (index === -1) {
                    if (delta === -1 && hiddenIds[0] === id) {
                        focusAfterMoveRef.current = id;
                        show(id, ids.length);
                    }
                } else if (delta === 1 && index === ids.length - 1) {
                    focusAfterMoveRef.current = canHide(id) ? id : null;
                    hide(id);
                } else {
                    show(id, index + delta);
                }
            },
        };
    }

    return { getItemProps, getListProps, getHandleProps, announcement };
}
