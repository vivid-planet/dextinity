import { useState } from "react";

/** The editor's personal settings, kept in the browser like a user's preferences. */
export interface EditorPreferences {
    /** In pixels; unset, the editor has its default width. */
    editorWidth?: number;
    shouldEditAfterAdding: boolean;
    /** Dims all but the selected block in the preview. */
    isFocusMode: boolean;
    /** Marks the blocks changed since saving. */
    showChanges: boolean;
    /** Shows spaces and anchors in the preview, which are invisible on the website. */
    showLayoutHighlights: boolean;
}

const defaultPreferences: EditorPreferences = {
    shouldEditAfterAdding: true,
    isFocusMode: false,
    showChanges: true,
    showLayoutHighlights: true,
};

const storageKey = "dextinity-cms-prototype-editor-preferences";

function readPreferences(): EditorPreferences {
    try {
        const stored = localStorage.getItem(storageKey);
        return stored != null ? { ...defaultPreferences, ...JSON.parse(stored) } : defaultPreferences;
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
