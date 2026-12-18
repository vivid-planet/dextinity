"use client";

import { useEffect, useRef } from "react";

import { parseKeyboardShortcut } from "./formatKeyboardShortcut";
import { useKeyboardShortcutPlatform } from "./keyboardShortcutPlatform";
import { matchesKeyboardShortcut } from "./matchesKeyboardShortcut";

function isEditable(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) {
        return false;
    }
    return target.isContentEditable || target.closest("input, textarea, select, [contenteditable='true']") != null;
}

export interface KeyboardShortcutOptions {
    /**
     * Listens only while true, e.g. while a page is in edit mode.
     *
     * @defaultValue `true`
     */
    enabled?: boolean;
    /**
     * Also fires while typing in a text field. Off by default for shortcuts without a modifier, so typing `/` or `?` in a field
     * stays typing; shortcuts with `mod` always fire.
     */
    allowInEditable?: boolean;
}

/**
 * Calls `onShortcut` when the shortcut is pressed anywhere in the document, e.g. `"mod+s"` to save or `"/"` to focus the search.
 * The browser's own action for the keys is prevented. A key event something else already handled (`defaultPrevented`) is ignored.
 * `mod` follows the platform of the nearest `KeyboardShortcutProvider`, else the detected one.
 */
export function useKeyboardShortcut(shortcut: string, onShortcut: (event: KeyboardEvent) => void, options: KeyboardShortcutOptions = {}) {
    const { enabled = true, allowInEditable = false } = options;
    const apple = useKeyboardShortcutPlatform() === "apple";
    const onShortcutRef = useRef(onShortcut);
    onShortcutRef.current = onShortcut;

    useEffect(() => {
        if (!enabled) {
            return;
        }
        const hasModifier = parseKeyboardShortcut(shortcut).mod;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.isComposing || !matchesKeyboardShortcut(event, shortcut, apple)) {
                return;
            }
            if (!hasModifier && !allowInEditable && isEditable(event.target)) {
                return;
            }
            event.preventDefault();
            onShortcutRef.current(event);
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [shortcut, enabled, allowInEditable, apple]);
}
