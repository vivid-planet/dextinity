---
"@dextinity/admin": minor
---

Add `TipTapRichTextEditorView` to use the UI of `TipTapRichTextEditor` with a TipTap editor you create yourself

Create the editor with the extensions of `getTipTapRichTextExtensions` for the same options, plus your own, for instance to store the content as Markdown or HTML:

```tsx
const extensions = [...getTipTapRichTextExtensions(options), MyExtension];

function DescriptionEditor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
    const editor = useEditor({ extensions, content: html, onUpdate: ({ editor }) => onChange(editor.getHTML()) });

    return editor ? <TipTapRichTextEditorView editor={editor} options={options} /> : null;
}
```
