import { clsx } from "clsx";
import { Children, type DragEvent, forwardRef, type HTMLAttributes, isValidElement, type KeyboardEvent, type ReactNode, useState } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import { Tooltip } from "../tooltip/Tooltip";
import styles from "./BlockList.module.scss";
import { BlockListItemContext, type BlockListItemContextValue } from "./blockListContext";

export interface BlockListLabels {
    /** The button at the end of the list. */
    add: string;
    /** The accessible name of the buttons before and between blocks. */
    insert: string;
}

const defaultLabels: BlockListLabels = {
    add: "Add block",
    insert: "Insert block here",
};

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type BlockListOwnerState = {
    reorderable: boolean;
    addable: boolean;
};

export interface BlockListSlotProps {
    /** Props for the `header` slot, the row that holds `header`. */
    header?: SlotPropsValue<BlockListOwnerState, "li">;
    /** Props for each `insertButton` slot, the button before the first block and between two blocks. */
    insertButton?: SlotPropsValue<BlockListOwnerState, "button">;
    /** Props for the `addButton` slot, the button at the end of the list. */
    addButton?: SlotPropsValue<BlockListOwnerState, "button">;
}

export interface BlockListProps extends Omit<HTMLAttributes<HTMLUListElement>, "className" | "children"> {
    /** A row above the blocks, e.g. a `BlockListHeader` with the select-all checkbox and the bulk actions. */
    header?: ReactNode;
    /** The accessible name of the list, e.g. "Blocks". */
    "aria-label": string;
    /**
     * Called when a block is moved by dragging its grip or with the arrow keys on it, with its current and its new index. Without it,
     * blocks can't be moved.
     */
    onReorder?: (fromIndex: number, toIndex: number) => void;
    /**
     * Called with the index a new block should go to, from the buttons before the first block, between blocks, and at the end. Without it,
     * there are none.
     */
    onAdd?: (index: number) => void;
    /**
     * Whether something dragged from outside the list can be dropped in it, e.g. a new block from a palette. While dragging, the browser
     * only reveals the formats in `dataTransfer.types`, not the data. Needs `onInsertDrop`, and `onAdd` to take the first block of an
     * empty list, which is dropped on the add button.
     */
    acceptsDrop?: (dataTransfer: DataTransfer) => boolean;
    /** Called when something `acceptsDrop` takes is dropped, with the index it should go to. */
    onInsertDrop?: (index: number, dataTransfer: DataTransfer) => void;
    /** The built-in texts. */
    labels?: Partial<BlockListLabels>;
    /** The blocks, as `Block` elements in their order. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BlockListSlotProps;
}

interface DropTarget {
    index: number;
    position: "before" | "after";
}

/**
 * The blocks of a page in their order: move them by dragging or with the keyboard, and add new ones before, between, or after them. A
 * block's fields can hold a nested `BlockList`, e.g. the blocks of a column; each list moves only its own blocks.
 */
export const BlockList = forwardRef<HTMLUListElement, BlockListProps>(function BlockList(
    { children, header, onReorder, onAdd, acceptsDrop, onInsertDrop, labels: labelsProp, className, slotProps, ...restProps },
    ref,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: BlockListOwnerState = { reorderable: onReorder != null, addable: onAdd != null };
    const [draggedIndex, setDraggedIndex] = useState<number>();
    const [dropTarget, setDropTarget] = useState<DropTarget>();
    const [focusGripIndex, setFocusGripIndex] = useState<number>();

    const blocks = Children.toArray(children).filter(isValidElement);
    const count = blocks.length;
    // Past the last block, the drop goes to the row of the add button
    const isOverAdd = dropTarget?.index === count;

    const accepts = (event: DragEvent) => draggedIndex == null && onInsertDrop != null && acceptsDrop?.(event.dataTransfer) === true;

    const move = (fromIndex: number, toIndex: number) => {
        if (onReorder == null || toIndex < 0 || toIndex >= count || toIndex === fromIndex) {
            return;
        }
        onReorder(fromIndex, toIndex);
        setFocusGripIndex(toIndex);
    };

    // A drag that is neither one of the list's own blocks nor accepted from outside, e.g. from a list nested in a block, is left alone
    const getDropProps = (getTarget: (event: DragEvent<HTMLElement>) => DropTarget) => ({
        onDragOver: (event: DragEvent<HTMLElement>) => {
            const isNew = accepts(event);
            if (draggedIndex == null && !isNew) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = isNew ? "copy" : "move";
            const target = getTarget(event);
            // Compares with the current state, as `onDragOverCapture` may have just cleared the target for a nested list that takes nothing
            setDropTarget((current) => (current?.index === target.index && current.position === target.position ? current : target));
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
            const isNew = accepts(event);
            if (draggedIndex == null && !isNew) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            const { index, position } = getTarget(event);
            const insertionIndex = index + (position === "after" ? 1 : 0);
            if (isNew) {
                onInsertDrop?.(insertionIndex, event.dataTransfer);
            } else if (draggedIndex != null) {
                move(draggedIndex, insertionIndex > draggedIndex ? insertionIndex - 1 : insertionIndex);
            }
            setDraggedIndex(undefined);
            setDropTarget(undefined);
        },
    });

    const createItemContext = (index: number): BlockListItemContextValue => ({
        index,
        count,
        reorderable: ownerState.reorderable,
        dropPosition: dropTarget?.index === index ? dropTarget.position : undefined,
        dragging: draggedIndex === index,
        focusGrip: focusGripIndex === index,
        onGripFocused: () => setFocusGripIndex(undefined),
        onGripKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };
            const offset = offsets[event.key];
            if (offset != null) {
                event.preventDefault();
                move(index, index + offset);
            } else if (event.key === "Home" || event.key === "End") {
                event.preventDefault();
                move(index, event.key === "Home" ? 0 : count - 1);
            }
        },
        onDragStart: (event: DragEvent<HTMLElement>) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(index));
            const item = event.currentTarget.closest("li");
            if (item != null) {
                event.dataTransfer.setDragImage(item, 24, 24);
            }
            setDraggedIndex(index);
        },
        onDragEnd: () => {
            setDraggedIndex(undefined);
            setDropTarget(undefined);
        },
        ...getDropProps((event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            return { index, position: event.clientY - rect.top < rect.height / 2 ? "before" : "after" };
        }),
    });

    const getInsertButtonProps = (index: number) =>
        resolveSlotProps<BlockListOwnerState, "button", "button">({
            ownProps: { className: styles.insertButton, type: "button", "aria-label": labels.insert, onClick: () => onAdd?.(index) },
            slotProps: slotProps?.insertButton,
            ownerState,
        });
    const headerProps = resolveSlotProps<BlockListOwnerState, "li", "li">({
        ownProps: { className: styles.header, role: "none" },
        slotProps: slotProps?.header,
        ownerState,
    });
    const addButtonProps = resolveSlotProps<BlockListOwnerState, "button", "button">({
        ownProps: { className: styles.addButton, type: "button", onClick: () => onAdd?.(count) },
        slotProps: slotProps?.addButton,
        ownerState,
    });

    return (
        <ul
            {...restProps}
            ref={ref}
            data-reorderable={ownerState.reorderable ? "" : undefined}
            data-addable={ownerState.addable ? "" : undefined}
            className={clsx(styles.root, className)}
            onDragOverCapture={(event) => {
                restProps.onDragOverCapture?.(event);
                // Over a nested list, only that list shows where the block lands
                if (dropTarget != null && event.target instanceof Element && event.target.closest(`.${styles.root}`) !== event.currentTarget) {
                    setDropTarget(undefined);
                }
            }}
            onDragLeave={(event) => {
                restProps.onDragLeave?.(event);
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDropTarget(undefined);
                }
            }}
        >
            {header != null && <li {...headerProps}>{header}</li>}
            {blocks.map((block, index) => (
                <BlockListItemContext.Provider key={block.key} value={createItemContext(index)}>
                    {ownerState.addable && (
                        <li role="none" className={styles.insert} {...getDropProps(() => ({ index, position: "before" }))}>
                            <Tooltip content={labels.insert}>
                                <button {...getInsertButtonProps(index)}>
                                    <Icon name="plus" />
                                </button>
                            </Tooltip>
                        </li>
                    )}
                    {block}
                </BlockListItemContext.Provider>
            ))}
            {ownerState.addable && (
                <li className={styles.add} data-drop={isOverAdd ? "" : undefined} {...getDropProps(() => ({ index: count, position: "before" }))}>
                    <button {...addButtonProps}>
                        <Icon name="plus" />
                        {labels.add}
                    </button>
                </li>
            )}
        </ul>
    );
});
