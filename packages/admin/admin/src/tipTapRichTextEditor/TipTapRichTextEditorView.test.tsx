import { type Editor, useEditor } from "@tiptap/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { act, cleanup, fireEvent, render, screen } from "../utils/test-utils";
import { getTipTapRichTextExtensions } from "./buildExtensions";
import type { TipTapRichTextEditorOptions } from "./options";
import { TipTapRichTextEditorView } from "./TipTapRichTextEditorView";

afterEach(cleanup);

const options: TipTapRichTextEditorOptions = {};
const extensions = getTipTapRichTextExtensions(options);

function HtmlEditor({
    html,
    onChange,
    onEditor,
    disabled,
}: {
    html: string;
    onChange: (html: string) => void;
    onEditor: (editor: Editor) => void;
    disabled?: boolean;
}) {
    const editor = useEditor({ extensions, content: html, onUpdate: ({ editor }) => onChange(editor.getHTML()) });

    useEffect(() => {
        if (editor) {
            onEditor(editor);
        }
    }, [editor, onEditor]);

    return editor ? <TipTapRichTextEditorView editor={editor} options={options} disabled={disabled} /> : null;
}

function renderHtmlEditor({ html, disabled }: { html: string; disabled?: boolean }) {
    const onChange = vi.fn();
    let editor: Editor | undefined;
    const result = render(
        <HtmlEditor
            html={html}
            onChange={onChange}
            onEditor={(createdEditor) => {
                editor = createdEditor;
            }}
            disabled={disabled}
        />,
    );
    const getEditor = () => {
        if (!editor) {
            throw new Error("Editor isn't ready");
        }
        return editor;
    };
    return { ...result, onChange, getEditor };
}

describe("TipTapRichTextEditorView", () => {
    it("should apply the toolbar's commands to an editor created outside of it", () => {
        const { getEditor, onChange } = renderHtmlEditor({ html: "<p>Text</p>" });
        act(() => {
            getEditor().commands.setTextSelection({ from: 1, to: 5 });
        });

        fireEvent.mouseDown(screen.getByRole("button", { name: "Bold" }));

        expect(onChange).toHaveBeenLastCalledWith('<p data-text-block="paragraph"><strong>Text</strong></p>');
        expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
    });

    it("should disable the toolbar and prevent editing when disabled", () => {
        const { getEditor, container } = renderHtmlEditor({ html: "<p>Text</p>", disabled: true });

        expect(getEditor().isEditable).toBe(false);
        expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
        expect(container.querySelector(".DextinityAdminTipTapRichTextEditor-root")).toHaveClass("Mui-disabled");
    });
});
