---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add row and column settings to the table block

Declare the settings with `createTableSettings` and pass them as `rowSettings` or `columnSettings` to `createTableBlock`, in the API and in the admin with the same keys, options and defaults.
A setting is a `checkbox`, a `select` or a `multiSelect`. The admin shows it in the menu of each row or column.
The table stores the value as a field of the row or column, so the site gets it with the row or column, e.g. `row.thickBorders`.
A missing or invalid value gets the `defaultValue`, e.g. in a row saved before the setting existed or in a row pasted from a table with other settings.
A `multiSelect` drops only the options that are no longer declared.

The column width and the highlighting are the settings `columnWidthSetting` and `highlightSetting`.
A table without own settings uses them, so existing tables keep their data and menus.
Own settings replace them, so spread them into the settings to keep them.
The keys `id` and `cellValues` are reserved, and the keys `size` and `highlighted` are reserved for the default settings.

With `getCellStyle`, the admin styles a cell in the grid by the settings of its row and column.
The values have the types of the declared settings, e.g. `boolean` for a checkbox or the union of the option values for a select.
Because these types come from the declarations, `getCellStyle` needs `rowSettings` and `columnSettings`.

```ts
// API
const TableBlock = createTableBlock(
    {
        cellBlock: RichTextBlock,
        rowSettings: createTableSettings({ ...highlightSetting, thickBorders: { type: "checkbox", defaultValue: false } }),
    },
    "Table",
);
```

```tsx
// Admin
const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    rowSettings: createTableSettings({
        ...highlightSetting,
        thickBorders: { type: "checkbox", label: <FormattedMessage id="table.thickBorders" defaultMessage="Thick borders" />, defaultValue: false },
    }),
    columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting }),
    getCellStyle: ({ row }) => ({ borderTop: row.thickBorders ? 2 : undefined }),
});
```
