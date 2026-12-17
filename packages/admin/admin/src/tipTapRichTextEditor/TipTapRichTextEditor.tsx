import { type ComponentsOverrides, type Theme, useThemeProps } from "@mui/material";
import { type Editor, type JSONContent, useEditor } from "@tiptap/react";
import { deepEqual } from "fast-equals";
import { useCallback, useEffect, useMemo, useRef } from "react";

import { buildTipTapExtensions } from "./buildExtensions";
import { limitListNesting } from "./listLevelMax";
import { resolveTipTapOptions, type TipTapResolvedOptions } from "./options";
import { ResolvedTipTapRichTextEditorView, type TipTapRichTextEditorClassKey, type TipTapRichTextEditorViewProps } from "./TipTapRichTextEditorView";

export type { TipTapRichTextEditorClassKey, TipTapRichTextEditorIconMapping } from "./TipTapRichTextEditorView";

export interface TipTapRichTextEditorProps extends Omit<TipTapRichTextEditorViewProps, "editor"> {
    value: JSONContent;
    onChange?: (value: JSONContent) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}

/**
 * Applies the limits the schema can't express to content that doesn't come in through a transaction.
 */
const normalizeContent = (content: JSONContent, listLevelMax: number | undefined) =>
    listLevelMax === undefined ? content : limitListNesting(content, listLevelMax);

export function TipTapRichTextEditor(inProps: TipTapRichTextEditorProps) {
    const { options, ...props } = useThemeProps({ props: inProps, name: "DextinityAdminTipTapRichTextEditor" });
    const resolvedOptions = useMemo(() => resolveTipTapOptions(options), [options]);
    return <ResolvedTipTapRichTextEditor resolvedOptions={resolvedOptions} {...props} />;
}

interface ResolvedTipTapRichTextEditorProps extends Omit<TipTapRichTextEditorProps, "options"> {
    resolvedOptions: TipTapResolvedOptions;
}

export const ResolvedTipTapRichTextEditor = ({
    value,
    onChange,
    resolvedOptions,
    readOnly = false,
    disabled = false,
    onFocus,
    onBlur,
    ...viewProps
}: ResolvedTipTapRichTextEditorProps) => {
    const { maxTextBlocks, listLevelMax } = resolvedOptions;
    const editable = !readOnly && !disabled;

    const latestCallbacks = useRef({ onChange, onFocus, onBlur });
    latestCallbacks.current = { onChange, onFocus, onBlur };

    // Content the editor holds that hasn't come back through `value` yet. Matched by identity, not by
    // value: content set from outside can be equal to one of these and still has to be applied.
    // Seeded with the content useEditor is created with, which the editor already holds at mount.
    const contentEmittedByEditor = useRef<JSONContent[]>([value]);

    const emitContent = useCallback((editorWithContent: Editor) => {
        const { onChange } = latestCallbacks.current;
        // Without onChange, the content never comes back through `value` to be removed again.
        if (!onChange) {
            return;
        }
        const content = editorWithContent.getJSON();
        contentEmittedByEditor.current.push(content);
        onChange(content);
    }, []);

    const extensions = buildTipTapExtensions(resolvedOptions);
    const editor = useEditor({
        extensions,
        content: normalizeContent(value, listLevelMax),
        editable,
        onUpdate: ({ editor }) => {
            if (maxTextBlocks !== undefined && editor.state.doc.childCount > maxTextBlocks) {
                // Remove excess text blocks (e.g. from paste)
                const { tr } = editor.state;
                const doc = editor.state.doc;
                // Find the resolved position after the maxTextBlocks-th child
                let pos = 0;
                for (let i = 0; i < maxTextBlocks; i++) {
                    pos += doc.child(i).nodeSize;
                }
                tr.delete(pos, doc.content.size);
                editor.view.dispatch(tr);
                return;
            }

            emitContent(editor);
        },
        onFocus: () => latestCallbacks.current.onFocus?.(),
        onBlur: () => latestCallbacks.current.onBlur?.(),
    });

    // The editor was created with the content normalized, which the value doesn't hold yet. Without it, the
    // value would keep content the API rejects until the next edit.
    useEffect(() => {
        if (editor && !deepEqual(normalizeContent(value, listLevelMax), value)) {
            // Content passed at creation skips the plugins, so they couldn't correct it yet, e.g. the style of an item moved into another list.
            const { state: editorState } = editor;
            editor.view.dispatch(editorState.tr.replaceWith(0, editorState.doc.content.size, editorState.doc.content).setMeta("addToHistory", false));
            emitContent(editor);
        }
        // Only at creation: later values are normalized when they're synced into the editor below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editor]);

    // useEditor applies its content once, at creation, so content set from outside needs re-syncing here.
    useEffect(() => {
        if (!editor) {
            return;
        }

        // React can render a keystroke's state after later keystrokes already reached the editor, so
        // applying anything the editor emitted itself would undo those later keystrokes.
        const emittedIndex = contentEmittedByEditor.current.indexOf(value);
        if (emittedIndex >= 0) {
            contentEmittedByEditor.current.splice(0, emittedIndex + 1);
            return;
        }

        contentEmittedByEditor.current.length = 0;

        if (deepEqual(value, editor.getJSON())) {
            return;
        }

        // setContent replaces the whole document, which moves the caret to the end.
        const { from, to } = editor.state.selection;
        const normalizedContent = normalizeContent(value, listLevelMax);
        editor.commands.setContent(normalizedContent, { emitUpdate: false });
        editor.commands.setTextSelection({ from, to });
        if (!deepEqual(normalizedContent, value)) {
            emitContent(editor);
        }
    }, [editor, value, listLevelMax, emitContent]);

    if (!editor) {
        return null;
    }

    return (
        <ResolvedTipTapRichTextEditorView editor={editor} resolvedOptions={resolvedOptions} readOnly={readOnly} disabled={disabled} {...viewProps} />
    );
};

declare module "@mui/material/styles" {
    interface ComponentsPropsList {
        DextinityAdminTipTapRichTextEditor: TipTapRichTextEditorProps;
    }

    interface ComponentNameToClassKey {
        DextinityAdminTipTapRichTextEditor: TipTapRichTextEditorClassKey;
    }

    interface Components {
        DextinityAdminTipTapRichTextEditor?: {
            defaultProps?: Partial<ComponentsPropsList["DextinityAdminTipTapRichTextEditor"]>;
            styleOverrides?: ComponentsOverrides<Theme>["DextinityAdminTipTapRichTextEditor"];
        };
    }
}
