import { RteBold } from "@dextinity/admin-icons";
import { type Editor, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { act, cleanup, fireEvent, render, screen, within } from "../utils/test-utils";
import { TipTapRichTextEditorFrame } from "./TipTapRichTextEditorFrame";
import { TipTapRichTextEditorToolbar, TipTapRichTextEditorToolbarGroup, TipTapRichTextEditorToolbarSelect } from "./TipTapRichTextEditorToolbar";
import { TipTapRichTextEditorToolbarButton } from "./TipTapRichTextEditorToolbarButton";

afterEach(cleanup);

const extensions = [StarterKit.configure({ heading: { levels: [2] }, trailingNode: false })];

function OwnEditor({ onEditor, disabled }: { onEditor: (editor: Editor) => void; disabled?: boolean }) {
    const editor = useEditor({ extensions, content: "<p>Text</p>" });

    useEffect(() => {
        if (editor) {
            onEditor(editor);
        }
    }, [editor, onEditor]);

    if (!editor) {
        return null;
    }

    return (
        <TipTapRichTextEditorFrame
            editor={editor}
            disabled={disabled}
            toolbar={
                <TipTapRichTextEditorToolbar disabled={disabled}>
                    <TipTapRichTextEditorToolbarGroup>
                        <TipTapRichTextEditorToolbarSelect
                            value={editor.isActive("heading") ? "heading" : "paragraph"}
                            options={[
                                { value: "paragraph", label: "Paragraph" },
                                { value: "heading", label: "Heading" },
                            ]}
                            onChange={(value) =>
                                value === "heading"
                                    ? editor.chain().focus().setHeading({ level: 2 }).run()
                                    : editor.chain().focus().setParagraph().run()
                            }
                            ariaLabel="Text type"
                        />
                    </TipTapRichTextEditorToolbarGroup>
                    <TipTapRichTextEditorToolbarGroup>
                        <TipTapRichTextEditorToolbarButton
                            icon={<RteBold />}
                            tooltip="Bold"
                            selected={editor.isActive("bold")}
                            onClick={() => editor.chain().focus().toggleBold().run()}
                        />
                    </TipTapRichTextEditorToolbarGroup>
                </TipTapRichTextEditorToolbar>
            }
        />
    );
}

function renderOwnEditor({ disabled }: { disabled?: boolean } = {}) {
    let editor: Editor | undefined;
    const result = render(
        <OwnEditor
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
    return { ...result, getEditor };
}

describe("TipTapRichTextEditorToolbar", () => {
    it("should run the commands of its buttons and selects on an editor without the editor's options", () => {
        const { getEditor } = renderOwnEditor();
        act(() => {
            getEditor().commands.setTextSelection({ from: 1, to: 5 });
        });

        fireEvent.mouseDown(screen.getByRole("button", { name: "Bold" }));
        fireEvent.mouseDown(screen.getByRole("combobox", { name: "Text type" }));
        fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: "Heading" }));

        expect(getEditor().getHTML()).toBe("<h2><strong>Text</strong></h2>");
    });

    it("should disable its buttons and selects and show the frame as disabled", () => {
        const { container } = renderOwnEditor({ disabled: true });

        expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
        expect(screen.getByRole("combobox", { name: "Text type" })).toHaveAttribute("aria-disabled", "true");
        expect(container.querySelector(".DextinityAdminTipTapRichTextEditorFrame-root")).toHaveClass("Mui-disabled");
        expect(container.querySelector(".DextinityAdminTipTapRichTextEditorToolbar-root")).toHaveClass("Mui-disabled");
    });
});
