import { isSymbolKey, normalizeKey, parseKeyboardShortcut } from "./formatKeyboardShortcut";
import { isApplePlatform } from "./isApplePlatform";

/**
 * Whether a keyboard event matches a shortcut such as `"mod+s"`, `"shift+mod+n"`, `"/"` or `"Escape"`.
 *
 * `mod` is ⌘ on Apple platforms and Ctrl elsewhere. Shift and Alt are ignored for keys that are symbols (e.g. `"?"` or `"\\"`), since
 * keyboard layouts differ in whether they need them: `\\` is AltGr+ß on German Windows keyboards and ⌥⇧7 on German Macs.
 */
export function matchesKeyboardShortcut(
    event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "shiftKey" | "altKey">,
    shortcut: string,
    apple = isApplePlatform(),
) {
    const parsed = parseKeyboardShortcut(shortcut);
    const modPressed = apple ? event.metaKey : event.ctrlKey;
    const otherModifierPressed = apple ? event.ctrlKey : event.metaKey;
    const isSymbol = isSymbolKey(parsed.key);
    // AltGr reports Ctrl and Alt as pressed on Windows, so with it Ctrl can't tell whether `mod` is pressed too
    const altGr = !apple && isSymbol && event.ctrlKey && event.altKey;

    if (normalizeKey(event.key) !== parsed.key) {
        return false;
    }
    if (otherModifierPressed || (!altGr && modPressed !== parsed.mod)) {
        return false;
    }
    if (parsed.alt ? !event.altKey : event.altKey && !isSymbol) {
        return false;
    }
    return isSymbol || event.shiftKey === parsed.shift;
}
