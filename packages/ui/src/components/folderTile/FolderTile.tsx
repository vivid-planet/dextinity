import { clsx } from "clsx";
import { forwardRef, type HTMLAttributes, type ReactNode, type SyntheticEvent } from "react";

import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { Icon } from "../icon/Icon";
import styles from "./FolderTile.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type FolderTileOwnerState = {
    selected: boolean;
    dropTarget: boolean;
    selecting: boolean;
};

export interface FolderTileSlotProps {
    /** Props for the `icon` slot, which holds the `icon`. */
    icon?: SlotPropsValue<FolderTileOwnerState, "span">;
    /** Props for the `checkbox` slot, which holds the `checkbox` in place of the icon. */
    checkbox?: SlotPropsValue<FolderTileOwnerState, "span">;
    /** Props for the `text` slot, which holds the title and the meta line. */
    text?: SlotPropsValue<FolderTileOwnerState, "span">;
    /** Props for the `actions` slot, which holds the `actions` at the end. */
    actions?: SlotPropsValue<FolderTileOwnerState, "span">;
}

export interface FolderTileProps extends Omit<HTMLAttributes<HTMLDivElement>, "className" | "children" | "title"> {
    /** The folder name. */
    title: ReactNode;
    /** Details below the name, e.g. "12 items". */
    meta?: ReactNode;
    /** The icon at the start, e.g. a folder that is shared. Shows a folder when left out. */
    icon?: ReactNode;
    /**
     * Marks the folder as selected.
     *
     * @defaultValue `false`
     */
    selected?: boolean;
    /**
     * Shows the folder as the place where the dragged items go if the user drops them now. Say where they go in an announcement too:
     * screen readers don't learn it from the tile.
     *
     * @defaultValue `false`
     */
    dropTarget?: boolean;
    /**
     * A `Checkbox` that selects the folder. It takes the place of the icon while the pointer is over it or it has focus, while the
     * folder is `selected`, and while `selecting`. Clicks and key presses in it don't reach the tile's own handlers.
     */
    checkbox?: ReactNode;
    /**
     * The folder's actions, usually a `Menu` behind a small `IconButton` with the `text` variant, at the end. They show while the pointer
     * is over the tile or the focus is inside it, while the folder is `selected`, and while a menu of the actions is open. Clicks and key
     * presses in them don't reach the tile's own handlers.
     */
    actions?: ReactNode;
    /**
     * Shows the `checkbox` all the time, e.g. while the user selects several items and at least one is selected.
     *
     * @defaultValue `false`
     */
    selecting?: boolean;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: FolderTileSlotProps;
}

// Keeps clicks and key presses in the checkbox and the actions, including those in a menu's popup, from also opening or selecting the
// folder
function stopPropagation(event: SyntheticEvent) {
    event.stopPropagation();
}

/**
 * A folder in a library of files, next to the files' `AssetThumbnail`s: an icon, the name, and a meta line such as the number of
 * items, with a checkbox and actions. Shows whether the folder is selected or a drop target.
 */
export const FolderTile = forwardRef<HTMLDivElement, FolderTileProps>(function FolderTile(
    { title, meta, icon, selected = false, dropTarget = false, checkbox, actions, selecting = false, className, slotProps, ...restProps },
    ref,
) {
    const ownerState: FolderTileOwnerState = { selected, dropTarget, selecting };

    const iconProps = resolveSlotProps<FolderTileOwnerState, "span", "span">({
        ownProps: { className: styles.icon, "aria-hidden": true },
        slotProps: slotProps?.icon,
        ownerState,
    });
    const checkboxProps = resolveSlotProps<FolderTileOwnerState, "span", "span">({
        ownProps: { className: styles.checkbox, onClick: stopPropagation, onKeyDown: stopPropagation },
        slotProps: slotProps?.checkbox,
        ownerState,
    });
    const textProps = resolveSlotProps<FolderTileOwnerState, "span", "span">({
        ownProps: { className: styles.text },
        slotProps: slotProps?.text,
        ownerState,
    });
    const actionsProps = resolveSlotProps<FolderTileOwnerState, "span", "span">({
        ownProps: { className: styles.actions, onClick: stopPropagation, onKeyDown: stopPropagation },
        slotProps: slotProps?.actions,
        ownerState,
    });

    return (
        <div
            {...restProps}
            ref={ref}
            data-selected={ownerState.selected ? "" : undefined}
            data-droptarget={ownerState.dropTarget ? "" : undefined}
            data-selecting={ownerState.selecting ? "" : undefined}
            className={clsx(styles.root, className)}
        >
            <span {...iconProps}>{icon ?? <Icon name="folder" />}</span>
            {checkbox != null && <span {...checkboxProps}>{checkbox}</span>}
            <span {...textProps}>
                <span className={styles.title}>{title}</span>
                {meta != null && <span className={styles.meta}>{meta}</span>}
            </span>
            {actions != null && <span {...actionsProps}>{actions}</span>}
        </div>
    );
});
