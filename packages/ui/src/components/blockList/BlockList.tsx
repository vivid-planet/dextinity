import { clsx } from "clsx";
import {
    Children,
    type DragEvent,
    type ElementType,
    type ForwardedRef,
    forwardRef,
    type HTMLAttributes,
    isValidElement,
    type KeyboardEvent,
    type ReactNode,
    type RefAttributes,
    useState,
} from "react";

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

type BlockListButtonElement = ElementType<{ type?: "button" }>;

export interface BlockListSlots<
    Header extends ElementType = "li",
    InsertButton extends BlockListButtonElement = "button",
    AddButton extends BlockListButtonElement = "button",
> {
    /**
     * Element for the `header` slot.
     *
     * @defaultValue `li`
     */
    header?: Header;
    /**
     * Element for the `insertButton` slot.
     *
     * @defaultValue `button`
     */
    insertButton?: InsertButton;
    /**
     * Element for the `addButton` slot.
     *
     * @defaultValue `button`
     */
    addButton?: AddButton;
}

export interface BlockListSlotProps<
    Header extends ElementType = "li",
    InsertButton extends BlockListButtonElement = "button",
    AddButton extends BlockListButtonElement = "button",
> {
    /** Props for the `header` slot, the row that holds `header`. */
    header?: SlotPropsValue<BlockListOwnerState, Header>;
    /** Props for each `insertButton` slot, the button before the first block and between two blocks. */
    insertButton?: SlotPropsValue<BlockListOwnerState, InsertButton>;
    /** Props for the `addButton` slot, the button at the end of the list. */
    addButton?: SlotPropsValue<BlockListOwnerState, AddButton>;
}

export interface BlockListProps<
    Header extends ElementType = "li",
    InsertButton extends BlockListButtonElement = "button",
    AddButton extends BlockListButtonElement = "button",
> extends Omit<HTMLAttributes<HTMLUListElement>, "className" | "children"> {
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
    /** The built-in texts. */
    labels?: Partial<BlockListLabels>;
    /** The blocks, as `Block` elements in their order. */
    children?: ReactNode;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: BlockListSlots<Header, InsertButton, AddButton>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: BlockListSlotProps<Header, InsertButton, AddButton>;
}

interface DropTarget {
    index: number;
    position: "before" | "after";
}

/**
 * The blocks of a page in their order: move them by dragging or with the keyboard, and add new ones before, between, or after them. A
 * block's fields can hold a nested `BlockList`, e.g. the blocks of a column; each list moves only its own blocks.
 */
export const BlockList: <
    Header extends ElementType = "li",
    InsertButton extends BlockListButtonElement = "button",
    AddButton extends BlockListButtonElement = "button",
>(
    props: BlockListProps<Header, InsertButton, AddButton> & RefAttributes<HTMLUListElement>,
) => ReactNode = forwardRef(function BlockList<
    Header extends ElementType = "li",
    InsertButton extends BlockListButtonElement = "button",
    AddButton extends BlockListButtonElement = "button",
>(
    {
        children,
        header,
        onReorder,
        onAdd,
        labels: labelsProp,
        className,
        slots,
        slotProps,
        ...restProps
    }: BlockListProps<Header, InsertButton, AddButton>,
    ref: ForwardedRef<HTMLUListElement>,
) {
    const labels = { ...defaultLabels, ...labelsProp };
    const ownerState: BlockListOwnerState = { reorderable: onReorder != null, addable: onAdd != null };
    const [draggedIndex, setDraggedIndex] = useState<number>();
    const [dropTarget, setDropTarget] = useState<DropTarget>();
    const [focusGripIndex, setFocusGripIndex] = useState<number>();

    const blocks = Children.toArray(children).filter(isValidElement);
    const count = blocks.length;

    const move = (fromIndex: number, toIndex: number) => {
        if (onReorder == null || toIndex < 0 || toIndex >= count || toIndex === fromIndex) {
            return;
        }
        onReorder(fromIndex, toIndex);
        setFocusGripIndex(toIndex);
    };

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
        onDragOver: (event: DragEvent<HTMLElement>) => {
            // A drag from another list, e.g. one nested in a block, is left to that list
            if (draggedIndex == null) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = "move";
            const rect = event.currentTarget.getBoundingClientRect();
            const position = event.clientY - rect.top < rect.height / 2 ? "before" : "after";
            if (dropTarget?.index !== index || dropTarget.position !== position) {
                setDropTarget({ index, position });
            }
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
            if (draggedIndex == null) {
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            if (dropTarget != null) {
                const insertionIndex = dropTarget.index + (dropTarget.position === "after" ? 1 : 0);
                move(draggedIndex, insertionIndex > draggedIndex ? insertionIndex - 1 : insertionIndex);
            }
            setDraggedIndex(undefined);
            setDropTarget(undefined);
        },
    });

    const HeaderSlot: ElementType = slots?.header ?? "li";
    const InsertButtonSlot: ElementType = slots?.insertButton ?? "button";
    const AddButtonSlot: ElementType = slots?.addButton ?? "button";

    const getInsertButtonProps = (index: number) =>
        resolveSlotProps<BlockListOwnerState, InsertButton, "button">({
            ownProps: { className: styles.insertButton, type: "button", "aria-label": labels.insert, onClick: () => onAdd?.(index) },
            slotProps: slotProps?.insertButton,
            ownerState,
        });
    const headerProps = resolveSlotProps<BlockListOwnerState, Header, "li">({
        ownProps: { className: styles.header, role: "none" },
        slotProps: slotProps?.header,
        ownerState,
    });
    const addButtonProps = resolveSlotProps<BlockListOwnerState, AddButton, "button">({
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
            onDragLeave={(event) => {
                restProps.onDragLeave?.(event);
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                    setDropTarget(undefined);
                }
            }}
        >
            {header != null && <HeaderSlot {...headerProps}>{header}</HeaderSlot>}
            {blocks.map((block, index) => (
                <BlockListItemContext.Provider key={block.key} value={createItemContext(index)}>
                    {ownerState.addable && (
                        <li role="none" className={styles.insert}>
                            <Tooltip content={labels.insert}>
                                <InsertButtonSlot {...getInsertButtonProps(index)}>
                                    <Icon name="plus" />
                                </InsertButtonSlot>
                            </Tooltip>
                        </li>
                    )}
                    {block}
                </BlockListItemContext.Provider>
            ))}
            {ownerState.addable && (
                <li className={styles.add}>
                    <AddButtonSlot {...addButtonProps}>
                        <Icon name="plus" />
                        {labels.add}
                    </AddButtonSlot>
                </li>
            )}
        </ul>
    );
});
