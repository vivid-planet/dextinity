import { act, render } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import type { FieldRenderProps } from "react-final-form";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { FinalFormTipTapRichTextStringEditor, type TipTapRichTextStringFormat } from "./TipTapRichTextStringField";

const htmlFormat: TipTapRichTextStringFormat = {
    extensions: [StarterKit.configure({ trailingNode: false })],
    contentType: "html",
    serialize: (editor) => editor.getHTML(),
};

// TipTap attaches the editor to its element.
function getEditor(container: HTMLElement): Editor {
    const editor = container.querySelector<HTMLElement & { editor?: Editor }>(".tiptap")?.editor;
    if (!editor) {
        throw new Error("Editor isn't ready");
    }
    return editor;
}

const insertText = (editor: Editor, value: string) => editor.chain().focus().insertContent({ type: "text", text: value }).run();

function renderEditor(initialValue: string) {
    const onChange = vi.fn();
    const renderWithValue = (value: string) => (
        <IntlProvider locale="en">
            <FinalFormTipTapRichTextStringEditor
                {...({ input: { name: "description", value, onChange, onFocus: () => {}, onBlur: () => {} }, meta: {} } as FieldRenderProps<string>)}
                contentFormat={htmlFormat}
            />
        </IntlProvider>
    );
    const result = render(renderWithValue(initialValue));
    return {
        rerender: (value: string) => result.rerender(renderWithValue(value)),
        getEditor: () => getEditor(result.container),
        onChange,
    };
}

describe("TipTapRichTextStringField", () => {
    it("should not undo later changes when an earlier value of the editor comes back", () => {
        const { getEditor, onChange, rerender } = renderEditor("<p></p>");

        act(() => {
            insertText(getEditor(), "a");
            insertText(getEditor(), "b");
        });
        // React renders the value of the first change after the second already reached the editor.
        rerender(onChange.mock.calls[0][0]);

        expect(getEditor().getHTML()).toBe("<p>ab</p>");
    });

    it("should apply a value from outside", () => {
        const { getEditor, onChange, rerender } = renderEditor("<p></p>");

        act(() => {
            insertText(getEditor(), "a");
        });
        rerender(onChange.mock.calls[0][0]);
        rerender("<p>b</p>");

        expect(getEditor().getHTML()).toBe("<p>b</p>");
    });
});
