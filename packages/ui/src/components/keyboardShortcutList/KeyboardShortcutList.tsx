import { clsx } from "clsx";
import { type ElementType, type ForwardedRef, forwardRef, Fragment, type ReactNode, type RefAttributes, type TableHTMLAttributes } from "react";

import { keysByContent } from "../../utils/keysByContent";
import { resolveSlotProps, type SlotPropsValue } from "../../utils/slotProps";
import { KeyboardShortcut } from "../keyboardShortcut/KeyboardShortcut";
import styles from "./KeyboardShortcutList.module.scss";

/**
 * The resolved configuration that influences the component's appearance or behavior.
 */
export type KeyboardShortcutListOwnerState = Record<string, never>;

interface KeyboardShortcutListItemBase {
    /** What the shortcut does, e.g. "Open the command palette". */
    description: string;
}

interface KeyboardShortcutListItemWithKeyboardShortcut extends KeyboardShortcutListItemBase {
    /**
     * The shortcut in the notation of `useKeyboardShortcut`, e.g. `"mod+k"`, shown for the platform as one key cap. Several shortcuts
     * are listed side by side and read as a list, for alternatives, e.g. `["mod+ArrowDown", "mod+o"]` for "Open", or one per part of
     * the description, e.g. `["mod+x", "mod+v"]` for "Cut and paste". The notation has no sequences of keys pressed one after another.
     */
    keyboardShortcut: string | string[];
    keys?: never;
}

interface KeyboardShortcutListItemWithKeys extends KeyboardShortcutListItemBase {
    /** Fixed key caps for what the notation doesn't cover, e.g. `["⇧", "Click"]` or `["Right-click"]`. */
    keys: string[];
    keyboardShortcut?: never;
}

/**
 * One row of a `KeyboardShortcutList`: a shortcut, or fixed key caps, with what it does.
 */
export type KeyboardShortcutListItem = KeyboardShortcutListItemWithKeyboardShortcut | KeyboardShortcutListItemWithKeys;

function keyboardShortcutsOf(item: KeyboardShortcutListItem): string[] {
    if (item.keyboardShortcut == null) {
        return [];
    }
    return typeof item.keyboardShortcut === "string" ? [item.keyboardShortcut] : item.keyboardShortcut;
}

export interface KeyboardShortcutListLabels {
    /** Header of the key column. */
    keys: string;
    /** Header of the description column. */
    description: string;
}

const defaultLabels: KeyboardShortcutListLabels = {
    keys: "Key",
    description: "Action",
};

export interface KeyboardShortcutListSlots<Keys extends ElementType = "span"> {
    /**
     * Element for the `keys` slot.
     *
     * @defaultValue `span`
     */
    keys?: Keys;
}

export interface KeyboardShortcutListSlotProps<Keys extends ElementType = "span"> {
    /** Props for the `keys` slot, the key caps of one shortcut. */
    keys?: SlotPropsValue<KeyboardShortcutListOwnerState, Keys>;
}

export interface KeyboardShortcutListProps<Keys extends ElementType = "span"> extends Omit<
    TableHTMLAttributes<HTMLTableElement>,
    "className" | "children"
> {
    /** The keyboard shortcuts, in the order they are listed. */
    keyboardShortcuts: KeyboardShortcutListItem[];
    /** Column headers; English defaults. */
    labels?: Partial<KeyboardShortcutListLabels>;
    /** Added alongside the component's own classes. */
    className?: string;
    /** Sets which element a named inner part renders as. */
    slots?: KeyboardShortcutListSlots<Keys>;
    /** Props for each slot, merged with the slot's own props rather than replacing them. */
    slotProps?: KeyboardShortcutListSlotProps<Keys>;
}

/**
 * Lists keyboard shortcuts with what they do, e.g. on a help page or in a "Keyboard shortcuts" dialog opened with `?`.
 */
export const KeyboardShortcutList: <Keys extends ElementType = "span">(
    props: KeyboardShortcutListProps<Keys> & RefAttributes<HTMLTableElement>,
) => ReactNode = forwardRef(function KeyboardShortcutList<Keys extends ElementType = "span">(
    { keyboardShortcuts, labels: labelsProp, className, slots, slotProps, ...restProps }: KeyboardShortcutListProps<Keys>,
    ref: ForwardedRef<HTMLTableElement>,
) {
    const ownerState: KeyboardShortcutListOwnerState = {};
    const labels = { ...defaultLabels, ...labelsProp };
    const KeysSlot: ElementType = slots?.keys ?? "span";

    const keysProps = resolveSlotProps<KeyboardShortcutListOwnerState, Keys, "span">({
        ownProps: { className: styles.keys },
        slotProps: slotProps?.keys,
        ownerState,
    });

    return (
        <table {...restProps} ref={ref} className={clsx(styles.root, className)}>
            <thead>
                <tr>
                    <th scope="col">{labels.keys}</th>
                    <th scope="col">{labels.description}</th>
                </tr>
            </thead>
            <tbody>
                {keyboardShortcuts.map((item) => {
                    const itemKeyboardShortcuts = keyboardShortcutsOf(item);
                    const shortcutKeys = keysByContent(itemKeyboardShortcuts);
                    const capKeys = keysByContent(item.keys ?? []);
                    return (
                        <tr key={`${[...itemKeyboardShortcuts, ...(item.keys ?? [])].join(" ")} ${item.description}`}>
                            <td>
                                <KeysSlot {...keysProps}>
                                    {itemKeyboardShortcuts.map((keyboardShortcut, index) => (
                                        <Fragment key={shortcutKeys[index]}>
                                            {index > 0 && <span className={styles.separator}>{", "}</span>}
                                            <KeyboardShortcut shortcut={keyboardShortcut} />
                                        </Fragment>
                                    ))}
                                    {item.keys?.map((key, index) => (
                                        <KeyboardShortcut key={capKeys[index]}>{key}</KeyboardShortcut>
                                    ))}
                                </KeysSlot>
                            </td>
                            <td>{item.description}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
});
