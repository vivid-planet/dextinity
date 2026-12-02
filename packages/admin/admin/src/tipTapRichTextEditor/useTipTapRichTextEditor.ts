import type { Content, Editor, JSONContent } from "@tiptap/core";
import { useEditor } from "@tiptap/react";
import { deepEqual } from "fast-equals";
import { useEffect, useMemo, useRef } from "react";

import { buildTipTapExtensions } from "./buildExtensions";
import { limitListNesting } from "./listLevelMax";
import type { TipTapResolvedOptions } from "./options";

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

/**
 * Applies the limits the schema can't express to content that doesn't come in through a transaction.
 */
const normalizeContent = (content: JSONContent, listLevelMax: number | undefined) =>
    listLevelMax === undefined ? content : limitListNesting(content, listLevelMax);

interface UseTipTapRichTextEditorParams {
    value: JSONContent;
    onChange?: (value: JSONContent) => void;
    resolvedOptions: TipTapResolvedOptions;
    editable: boolean;
    onFocus?: (editor: Editor) => void;
    onBlur?: () => void;
}

export function useTipTapRichTextEditor({
    value,
    onChange,
    resolvedOptions,
    editable,
    onFocus,
    onBlur,
}: UseTipTapRichTextEditorParams): Editor | null {
    const extensions = useMemo(() => buildTipTapExtensions(resolvedOptions), [resolvedOptions]);
    const { listLevelMax } = resolvedOptions;

    const latestCallbacks = useRef({ onChange, onFocus, onBlur });
    latestCallbacks.current = { onChange, onFocus, onBlur };

    // Content the editor holds that hasn't come back through `value` yet. Matched by identity, not by
    // value: content set from outside can be equal to one of these and still has to be applied.
    // Seeded with the content useEditor is created with, which the editor already holds at mount.
    const contentEmittedByEditor = useRef<JSONContent[]>([value]);

    const editor = useEditor(
        {
            extensions,
            content: normalizeContent(value, listLevelMax),
            editable,
            onUpdate: ({ editor }) => {
                const content = editor.getJSON();
                contentEmittedByEditor.current.push(content);
                latestCallbacks.current.onChange?.(content);
            },
            onFocus: ({ editor }) => latestCallbacks.current.onFocus?.(editor),
            onBlur: () => latestCallbacks.current.onBlur?.(),
        },
        [extensions],
    );

    useEffect(() => {
        if (editor && editor.isEditable !== editable) {
            // Without emitting an update, which would change the value.
            editor.setEditable(editable, false);
        }
    }, [editor, editable]);

    // useEditor applies its content once, at creation, so content set from outside needs re-syncing here.
    useEffect(() => {
        if (!editor) {
            return;
        }

        // React can render a keystroke's value after later keystrokes already reached the editor, so
        // applying content the editor emitted itself would undo those later keystrokes.
        const emittedIndex = contentEmittedByEditor.current.indexOf(value);
        if (emittedIndex >= 0) {
            contentEmittedByEditor.current.splice(0, emittedIndex + 1);
            return;
        }
        contentEmittedByEditor.current.length = 0;

        if (deepEqual(value, editor.getJSON())) {
            return;
        }

        // setContent replaces the whole document, which moves the cursor to the end.
        const { from, to } = editor.state.selection;
        editor.commands.setContent(normalizeContent(value, listLevelMax), { emitUpdate: false });
        editor.commands.setTextSelection({ from, to });
    }, [editor, value, listLevelMax]);

    return editor;
}
