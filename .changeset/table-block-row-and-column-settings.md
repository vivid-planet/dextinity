---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add row and column settings to the table block

Declare the settings with `createTableSettings` and pass them as `rowSettings` or `columnSettings` to `createTableBlock`, in the API and in the admin with the same keys, options and defaults.
A setting is a `checkbox`, a `select` or a `multiSelect`. The admin shows it in the menu of each row or column.
The table stores the value as a field of the row or column, so the site gets it with the row and column, e.g. `row.thickBorders`.
A row or column saved without a valid value gets the `defaultValue`.
The keys `id`, `cellValues`, `size` and `highlighted` are reserved.

```ts
// API
const TableBlock = createTableBlock(
    {
        cellBlock: RichTextBlock,
        rowSettings: createTableSettings({ thickBorders: { type: "checkbox", defaultValue: false } }),
    },
    "Table",
);

// Admin
const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    rowSettings: createTableSettings({
        thickBorders: { type: "checkbox", label: <FormattedMessage id="table.thickBorders" defaultMessage="Thick borders" />, defaultValue: false },
    }),
});
```
