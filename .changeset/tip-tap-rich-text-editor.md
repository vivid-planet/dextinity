---
"@dextinity/admin": minor
---

Add `TipTapRichTextEditor`, a TipTap rich text editor for form fields outside of blocks

It stores its content in the format of the TipTap rich text block and supports bold, italic, underline, strikethrough, sub, sup, the text blocks configured per field (paragraph and headings H1–H6 by default), ordered and unordered lists with an optional `listLevelMax`, links with the data of a link form, and undo/redo.
`TipTapRichTextEditorField` and `FinalFormTipTapRichTextEditor` integrate it with Final Form, `readOnly` shows only the content.

```tsx
const descriptionOptions: TipTapRichTextEditorOptions = {
    textBlocks: [
        { name: "paragraph", tag: "p", label: "Paragraph" },
        { name: "heading-2", tag: "h2", label: "Heading" },
    ],
    listLevelMax: 1,
    link: {
        createInitialData: () => ({ url: "" }),
        Form: ({ data, onChange }) => <TextField label="URL" value={data.url} onChange={(event) => onChange({ url: event.target.value })} />,
    },
};

<TipTapRichTextEditorField name="description" label="Description" options={descriptionOptions} />;
```

**Migrating from `@dextinity/admin-rte`**

`convertDraftJsToTipTapRichTextContent` converts the Draft.js content `@dextinity/admin-rte` stores, the same way the API's Draft.js migration of the TipTap rich text block does.
Use it to switch a field to the `TipTapRichTextEditorField`, e.g. when loading the form's initial values, so the value is stored as TipTap content the next time it's saved.

**Inserting text at the cursor**

`apiRef` and `onFocus` provide an API to insert text at the cursor from outside the editor, e.g. placeholders:

```tsx
const lastFocusedEditor = useRef<TipTapRichTextEditorApi | null>(null);

<Button onClick={() => lastFocusedEditor.current?.insertText("{{firstName}}")}>Insert first name</Button>
<TipTapRichTextEditorField name="text" onFocus={(api) => { lastFocusedEditor.current = api; }} />
```
