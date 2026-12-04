---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Support any block in the cells of `createTableBlock` and add the `cellBlock` option to replace `richText`

The cell block no longer needs a `ReadOnlyComponent`. A block without one shows its preview content in the table grid: its images as a thumbnail and its texts.
The new name of the option does not suggest rich text. `richText` is deprecated and keeps working until the next major.

```ts
// API
const TableContentBlock = createTableBlock({ cellBlock: RichTextBlock }, "TableContent");

// Admin
const TableContentBlock = createTableBlock({ cellBlock: RichTextBlock, name: "TableContent" });
```

In the cell editor, a block that sets `definesOwnPadding`, such as a one-of block, is edited on a paper. Selecting a block inside a cell in the site preview opens this cell.
