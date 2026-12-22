import { useState } from "react";

import type { PageBlock, PageBlockType } from "./pageBlocks";

/** Blocks saved under a name, to insert them on any page. */
export interface BlockSnippet {
    id: string;
    name: string;
    blocks: PageBlock[];
}

/** The editor's personal settings, kept in the browser like a user's preferences. */
export interface EditorPreferences {
    favoriteTypes: PageBlockType[];
    recentTypes: PageBlockType[];
    shouldEditAfterAdding: boolean;
    galleryView: "grid" | "list";
    /** Dims all but the selected block in the preview. */
    isFocusMode: boolean;
    /** Marks the blocks changed since saving. */
    showChanges: boolean;
    /** Shows spaces and anchors in the preview, which are invisible on the website. */
    showLayoutHighlights: boolean;
    snippets: BlockSnippet[];
}

const defaultPreferences: EditorPreferences = {
    favoriteTypes: ["heading", "richText"],
    recentTypes: ["contentGroup", "heading", "richText", "image", "space"],
    shouldEditAfterAdding: true,
    galleryView: "grid",
    isFocusMode: false,
    showChanges: true,
    showLayoutHighlights: true,
    snippets: [],
};

const storageKey = "dextinity-cms-prototype-editor-preferences";

function readPreferences(): EditorPreferences {
    try {
        const stored = localStorage.getItem(storageKey);
        const preferences: EditorPreferences = stored != null ? { ...defaultPreferences, ...JSON.parse(stored) } : defaultPreferences;
        // An editor who hasn't added a block yet still gets the latest blocks, from the types most pages start with
        return preferences.recentTypes.length > 0 ? preferences : { ...preferences, recentTypes: defaultPreferences.recentTypes };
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
