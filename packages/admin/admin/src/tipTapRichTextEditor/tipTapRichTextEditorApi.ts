import type { Content, Editor } from "@tiptap/core";

/**
 * Lets code outside the editor change its content, e.g. a button that inserts a placeholder at the cursor.
 */
export interface TipTapRichTextEditorApi {
    editor: Editor;
    focus: () => void;
    /**
     * Inserts plain text at the cursor, replacing the selection. The text isn't parsed as HTML.
     */
    insertText: (text: string) => void;
    /**
     * Inserts TipTap JSON at the cursor, replacing the selection.
     */
    insertContent: (content: Content) => void;
}

export function createTipTapRichTextEditorApi(editor: Editor): TipTapRichTextEditorApi {
    return {
        editor,
        focus: () => {
            editor.commands.focus();
        },
        insertText: (text) => {
            if (text.length > 0) {
                editor.chain().focus().insertContent({ type: "text", text }).run();
            }
        },
        insertContent: (content) => {
            editor.chain().focus().insertContent(content).run();
        },
    };
}
