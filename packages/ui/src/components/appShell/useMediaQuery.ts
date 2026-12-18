"use client";

import { useCallback, useSyncExternalStore } from "react";

function getServerSnapshot() {
    return false;
}

// Test environments such as jsdom have no `matchMedia`
function canMatchMedia() {
    return typeof window.matchMedia === "function";
}

/**
 * Whether the window matches a media query, updated when it changes. On the server, while hydrating, and without `matchMedia`
 * it is `false`, so the wide layout renders first.
 */
export function useMediaQuery(query: string) {
    const subscribe = useCallback(
        (onChange: () => void) => {
            if (!canMatchMedia()) {
                return () => {};
            }
            const mediaQueryList = window.matchMedia(query);
            mediaQueryList.addEventListener("change", onChange);
            return () => mediaQueryList.removeEventListener("change", onChange);
        },
        [query],
    );
    const getSnapshot = useCallback(() => canMatchMedia() && window.matchMedia(query).matches, [query]);

    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
