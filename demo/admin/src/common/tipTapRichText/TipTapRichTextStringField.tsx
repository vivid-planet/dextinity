import { Field, type FieldProps, isTipTapRichTextEmpty, type TipTapRichTextEditorOptions, TipTapRichTextEditorView } from "@dextinity/admin";
import type { Extensions } from "@tiptap/core";
import { type Editor, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import type { FieldRenderProps } from "react-final-form";

/**
 * How the field's string is read into and written from the editor, e.g. Markdown or HTML.
 */
export interface TipTapRichTextStringFormat {
    extensions: Extensions;
    contentType: "markdown" | "html";
    serialize: (editor: Editor) => string;
}

interface TipTapRichTextStringEditorOwnProps {
    /**
     * Define the options and content format outside of the component, so they keep their identity between renders.
     */
    options: TipTapRichTextEditorOptions;
    contentFormat: TipTapRichTextStringFormat;
    disabled?: boolean;
}

function FinalFormTipTapRichTextStringEditor({
    input: { value, onChange, onFocus, onBlur },
    options,
    contentFormat,
    disabled,
}: FieldRenderProps<string> & TipTapRichTextStringEditorOwnProps) {
    // The value the editor emitted last, so it isn't set back into the editor, which would move the caret.
    const emittedValue = useRef(value || "");

    const editor = useEditor({
        extensions: contentFormat.extensions,
        content: value || "",
        contentType: contentFormat.contentType,
        onUpdate: ({ editor }) => {
            emittedValue.current = isTipTapRichTextEmpty(editor.getJSON()) ? "" : contentFormat.serialize(editor);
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

    return editor ? <TipTapRichTextEditorView editor={editor} options={options} disabled={disabled} /> : null;
}

export type TipTapRichTextStringFieldProps = FieldProps<string, HTMLDivElement> & TipTapRichTextStringEditorOwnProps;

/**
 * Edits rich text stored as a string, e.g. Markdown or HTML, with the UI of `TipTapRichTextEditor`.
 */
export function TipTapRichTextStringField(props: TipTapRichTextStringFieldProps) {
    return <Field component={FinalFormTipTapRichTextStringEditor} {...props} />;
}
