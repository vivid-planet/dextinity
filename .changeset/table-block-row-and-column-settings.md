---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add row and column settings to the table block

Declare the settings with `createTableSettings` and pass them as `rowSettings` or `columnSettings` to `createTableBlock`, in the API and in the admin with the same keys, options and defaults.
A setting is a `checkbox` or a `select`. The admin shows it in the menu of each row or column, and the site gets its value as a field of the row or column, e.g. `row.thickBorders`.

The column width and the highlighting are the settings `columnWidthSetting` and `highlightSetting`, which a table without own settings uses.
Own settings replace them, so spread them into the settings to keep them.
With `getCellStyle`, the admin styles a cell in the grid by the settings of its row and column.

```tsx
const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    rowSettings: createTableSettings({
        ...highlightSetting,
        thickBorders: { type: "checkbox", label: <FormattedMessage id="table.thickBorders" defaultMessage="Thick borders" />, defaultValue: false },
    }),
    getCellStyle: ({ row }) => ({ borderTop: row.thickBorders ? 2 : undefined }),
});
```
