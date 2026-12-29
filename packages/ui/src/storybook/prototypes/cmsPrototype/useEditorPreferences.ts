import { useState } from "react";

import { blockTypes, type PageBlockType } from "./pageBlocks";

/** The editor's personal settings, kept in the browser like a user's preferences. */
export interface EditorPreferences {
    favoriteTypes: PageBlockType[];
    /** What a + opens. */
    addBlockWith: "drawer" | "quickMenu";
    /** Shows the blocks and assets in a sidebar beside the preview, to drag them to their place. */
    isSidebarOpen: boolean;
    sidebarTab: "blocks" | "assets";
    /** In pixels; unset, the sidebar and the editor have their default widths. */
    sidebarWidth?: number;
    editorWidth?: number;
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

    function update(change: Partial<EditorPreferences>) {
        setPreferences((current) => {
            const next = { ...current, ...change };
            try {
                localStorage.setItem(storageKey, JSON.stringify(next));
            } catch {
                // Without storage, e.g. when it is blocked or full, the settings last until the page is reloaded
            }
            return next;
        });
    }

    return [preferences, update] as const;
}
