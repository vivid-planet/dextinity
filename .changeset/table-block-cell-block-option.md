---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add the `cellBlock` option to `createTableBlock` to replace `richText`

The table accepts any block in its cells, so the option has a name that does not suggest rich text.
`richText` is deprecated and keeps working until the next major.

```ts
// API
const TableContentBlock = createTableBlock({ cellBlock: RichTextBlock }, "TableContent");

// Admin
const TableContentBlock = createTableBlock({ cellBlock: RichTextBlock, name: "TableContent" });
```
