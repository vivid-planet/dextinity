---
"@dextinity/admin": minor
---

Add the frame and toolbar parts of `TipTapRichTextEditor` to build an editor of your own with plain TipTap extensions

`TipTapRichTextEditorFrame` shows a TipTap editor with the frame of `TipTapRichTextEditor`. `TipTapRichTextEditorToolbar`, `TipTapRichTextEditorToolbarGroup` and `TipTapRichTextEditorToolbarSelect` build its toolbar, together with the existing `TipTapRichTextEditorToolbarButton`. They don't use the editor's options, so the toolbar can offer exactly what the editor's extensions support, for instance to store the content as Markdown:

```tsx
const extensions = [StarterKit, Markdown];

function DescriptionEditor({ markdown, onChange }: { markdown: string; onChange: (markdown: string) => void }) {
    const editor = useEditor({ extensions, content: markdown, contentType: "markdown", onUpdate: ({ editor }) => onChange(editor.getMarkdown()) });

    if (!editor) {
        return null;
    }

    return (
        <TipTapRichTextEditorFrame
            editor={editor}
            toolbar={
                <TipTapRichTextEditorToolbar>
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
```

The parts share the theme entry and class names of `TipTapRichTextEditor`, so a theme override of `DextinityAdminTipTapRichTextEditor` styles both.
