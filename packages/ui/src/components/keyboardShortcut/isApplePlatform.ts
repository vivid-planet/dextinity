/**
 * Whether the platform uses ⌘ (Apple devices) rather than Ctrl as the shortcut modifier. Without a browser, e.g. while rendering on the
 * server, it is `false`.
 */
export function isApplePlatform(): boolean {
    if (typeof navigator === "undefined") {
        return false;
    }
    return /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
}
