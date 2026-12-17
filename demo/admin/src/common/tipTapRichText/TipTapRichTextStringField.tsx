import { Field, type FieldProps, TipTapRichTextEditorFrame } from "@dextinity/admin";
import type { Extensions } from "@tiptap/core";
import { type Editor, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import type { FieldRenderProps } from "react-final-form";

import { TipTapRichTextStringEditorToolbar } from "./TipTapRichTextStringEditorToolbar";

/**
 * How the field's string is read into and written from the editor, e.g. Markdown or HTML. The extensions
 * decide what the editor and its toolbar offer, so only enable what the format can store.
 */
export interface TipTapRichTextStringFormat {
    extensions: Extensions;
    contentType: "markdown" | "html";
    serialize: (editor: Editor) => string;
}

interface TipTapRichTextStringEditorOwnProps {
    /**
     * Define the content format outside of the component, so it keeps its identity between renders.
     */
    contentFormat: TipTapRichTextStringFormat;
    disabled?: boolean;
}

function FinalFormTipTapRichTextStringEditor({
    input: { value, onChange, onFocus, onBlur },
    contentFormat,
    disabled = false,
}: FieldRenderProps<string> & TipTapRichTextStringEditorOwnProps) {
    // The value the editor emitted last, so it isn't set back into the editor, which would move the caret.
    const emittedValue = useRef(value || "");

    const editor = useEditor({
        extensions: contentFormat.extensions,
        content: value || "",
        contentType: contentFormat.contentType,
        editable: !disabled,
        onUpdate: ({ editor }) => {
            emittedValue.current = editor.isEmpty ? "" : contentFormat.serialize(editor);
            onChange(emittedValue.current);
        },
        onFocus: () => onFocus(),
        onBlur: () => onBlur(),
    });

    useEffect(() => {
        if (editor && (value || "") !== emittedValue.current) {
            emittedValue.current = value || "";
            editor.commands.setContent(value || "", { contentType: contentFormat.contentType, emitUpdate: false });
        }
    }, [editor, value, contentFormat]);

    useEffect(() => {
        if (editor && editor.isEditable === disabled) {
            editor.setEditable(!disabled, false);
        }
    }, [editor, disabled]);

    if (!editor) {
        return null;
    }

    return (
        <TipTapRichTextEditorFrame
            editor={editor}
            disabled={disabled}
            toolbar={<TipTapRichTextStringEditorToolbar editor={editor} disabled={disabled} />}
        />
    );
}

export type TipTapRichTextStringFieldProps = FieldProps<string, HTMLDivElement> & TipTapRichTextStringEditorOwnProps;

/**
 * Edits rich text stored as a string, e.g. Markdown or HTML, with a TipTap editor of its own shown with the
 * frame and toolbar parts of `TipTapRichTextEditor`.
 */
export function TipTapRichTextStringField(props: TipTapRichTextStringFieldProps) {
    return <Field component={FinalFormTipTapRichTextStringEditor} {...props} />;
}
