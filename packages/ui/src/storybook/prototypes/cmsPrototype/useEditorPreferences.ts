import { useState } from "react";

import { blockTypes, type PageBlockType } from "./pageBlocks";

/** The editor's personal settings, kept in the browser like a user's preferences. */
export interface EditorPreferences {
    favoriteTypes: PageBlockType[];
    /** What a + opens while the sidebar with the blocks is closed. */
    addBlockWith: "drawer" | "quickMenu";
    /** Shows the blocks and assets in a sidebar beside the preview, to drag them to their place. */
    isSidebarOpen: boolean;
    sidebarTab: "blocks" | "assets";
    shouldEditAfterAdding: boolean;
    galleryView: "grid" | "list";
    /** Dims all but the selected block in the preview. */
    isFocusMode: boolean;
    /** Marks the blocks changed since saving. */
    showChanges: boolean;
    /** Shows spaces and anchors in the preview, which are invisible on the website. */
    showLayoutHighlights: boolean;
}

const defaultPreferences: EditorPreferences = {
    favoriteTypes: ["heading", "richText"],
    addBlockWith: "drawer",
    isSidebarOpen: false,
    sidebarTab: "blocks",
    shouldEditAfterAdding: true,
    galleryView: "grid",
    isFocusMode: false,
    showChanges: true,
    showLayoutHighlights: true,
};

const storageKey = "dextinity-cms-prototype-editor-preferences";

function readPreferences(): EditorPreferences {
    try {
        const stored = localStorage.getItem(storageKey);
        if (stored == null) {
            return defaultPreferences;
        }
        const preferences: EditorPreferences = { ...defaultPreferences, ...JSON.parse(stored) };
        // Drops types that no longer exist
        return { ...preferences, favoriteTypes: preferences.favoriteTypes.filter((type) => type in blockTypes) };
    } catch {
        return defaultPreferences;
    }
}

export function useEditorPreferences() {
    const [preferences, setPreferences] = useState(readPreferences);

    function update(change: Partial<EditorPreferences> | ((current: EditorPreferences) => Partial<EditorPreferences>)) {
        setPreferences((current) => {
            const next = { ...current, ...(typeof change === "function" ? change(current) : change) };
            localStorage.setItem(storageKey, JSON.stringify(next));
            return next;
        });
    }

    return [preferences, update] as const;
}
