---
"@dextinity/admin": minor
---

Add `TipTapRichTextEditor` and `TipTapRichTextEditorField`

A TipTap-based rich text editor for fields outside of blocks, e.g. an entity's description. It stores TipTap JSON and supports the same options as `createTipTapRichTextBlock`. Links store the data of a form you pass, for instance a URL:

```tsx
const options: TipTapRichTextEditorOptions = {
    textBlocks: [
        { name: "paragraph", tag: "p", label: "Paragraph" },
        { name: "heading-2", tag: "h2", label: "Heading 2" },
    ],
    link: {
        createInitialData: () => ({ url: "" }),
        Form: ({ data, onChange }) => <TextField label="URL" value={data.url} onChange={(event) => onChange({ url: event.target.value })} />,
    },
};

<TipTapRichTextEditorField name="description" label="Description" options={options} required />;
```

A required field also rejects an editor the user emptied. Use `isTipTapRichTextEmpty` for the same check elsewhere.

`disabled` keeps the field's frame and disables its toolbar, while `readOnly` shows only the content.

To insert text at the cursor from outside the editor, e.g. placeholder buttons above several fields, use the API that `apiRef` and `onFocus` receive:

```tsx
const lastFocusedEditor = useRef<TipTapRichTextEditorApi | null>(null);

<Button onClick={() => lastFocusedEditor.current?.insertText("{{firstName}}")}>Insert first name</Button>
<TipTapRichTextEditorField name="greeting" label="Greeting" onFocus={(api) => (lastFocusedEditor.current = api)} />
```

To switch a field from `@dextinity/admin-rte`, convert its stored Draft.js content with `convertDraftJsToTipTapRichTextContent` when loading the form. The content is stored in the new format on the next save.
