import { useState } from "react";

import { Icon } from "../../../components/icon/Icon";
import type { IconName } from "../../../components/icon/iconRegistry";
import { IconButton } from "../../../components/iconButton/IconButton";
import { Menu } from "../../../components/menu/Menu";
import { MenuItem } from "../../../components/menu/MenuItem";
import { MenuSeparator } from "../../../components/menu/MenuSeparator";
import { Tooltip } from "../../../components/tooltip/Tooltip";
import styles from "./cmsPrototype.module.scss";

function ActionButton({
    label,
    icon,
    color = "secondary",
    onClick,
}: {
    label: string;
    icon: IconName;
    color?: "secondary" | "error";
    onClick: () => void;
}) {
    return (
        <Tooltip content={label}>
            <IconButton variant="text" color={color} size="small" aria-label={label} onClick={onClick}>
                <Icon name={icon} />
            </IconButton>
        </Tooltip>
    );
}

interface BlockSelectionActionsProps {
    /** Some of the selected blocks are visible. */
    hasVisible: boolean;
    /** Some of the selected blocks are hidden. */
    hasHidden: boolean;
    /** The list's blocks are given by the parent, so they can only be shown, hidden, and copied. */
    isFixed?: boolean;
    /** How many of the copied blocks fit into the list. */
    pastableCount: number;
    onVisibleChange: (visible: boolean) => void;
    onCopy: () => void;
    onDuplicate: () => void;
    onCut: () => void;
    onPaste: () => void;
    onRemove: () => void;
    onClear: () => void;
}

/**
 * The actions on the checked blocks, in the header of their list, so they are next to the checkboxes. The most used ones are buttons,
 * as the editor is narrow; the others are in the menu.
 */
export function BlockSelectionActions({
    hasVisible,
    hasHidden,
    isFixed = false,
    pastableCount,
    onVisibleChange,
    onCopy,
    onDuplicate,
    onCut,
    onPaste,
    onRemove,
    onClear,
}: BlockSelectionActionsProps) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const isMixed = hasVisible && hasHidden;
    return (
        <div role="group" aria-label="Actions for the selected blocks" className={styles.selectionActions}>
            <ActionButton label={hasVisible ? "Hide" : "Show"} icon={hasVisible ? "eye-off" : "eye"} onClick={() => onVisibleChange(!hasVisible)} />
            <ActionButton label="Copy" icon="copy" onClick={onCopy} />
            {!isFixed && (
                <>
                    <ActionButton label="Duplicate" icon="duplicate" onClick={onDuplicate} />
                    <ActionButton label="Delete" icon="trash" color="error" onClick={onRemove} />
                </>
            )}
            {(!isFixed || isMixed) && (
                <Menu
                    open={isMenuOpen}
                    onOpenChange={setIsMenuOpen}
                    placement="bottom-end"
                    trigger={
                        <IconButton variant="text" color="secondary" size="small" aria-label="More actions for the selected blocks">
                            <Icon name="more-horizontal" />
                        </IconButton>
                    }
                >
                    {isMixed && <MenuItem label="Show" icon={<Icon name="eye" />} onClick={() => onVisibleChange(true)} />}
                    {isMixed && !isFixed && <MenuSeparator />}
                    {!isFixed && (
                        <>
                            <MenuItem label="Cut" icon={<Icon name="cut" />} keyboardShortcut="mod+x" onClick={onCut} />
                            <MenuItem
                                label={pastableCount > 0 ? `Paste below (${pastableCount})` : "Paste below"}
                                icon={<Icon name="paste-add" />}
                                keyboardShortcut="mod+v"
                                disabled={pastableCount === 0}
                                disabledReason="Copy a block that fits here first"
                                onClick={onPaste}
                            />
                        </>
                    )}
                </Menu>
            )}
            <ActionButton label="Clear selection" icon="close" onClick={onClear} />
        </div>
    );
}
