---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Turn the column width and the highlighting of the table block into the settings `columnWidthSetting` and `highlightSetting`

A table without own `columnSettings` uses both settings for its columns, and a table without own `rowSettings` uses `highlightSetting` for its rows, so existing tables keep their data and menus.
A table that passes own settings only has the default settings it includes, so add them to keep them:

```ts
// API
const TableBlock = createTableBlock(
    {
        cellBlock: RichTextBlock,
        columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, thickBorders: { type: "checkbox", defaultValue: false } }),
        rowSettings: createTableSettings({ ...highlightSetting }),
    },
    "Table",
);
```

Use the settings exported by `@dextinity/cms-admin` in the admin in the same way. They also set the width of a column and the grey background of a highlighted row or column in the grid.
The admin recognizes them by their declaration object, so a copy changed by spreading it, e.g. `{ ...highlightSetting.highlighted, label }`, is an ordinary setting without these effects.

A duplicated or pasted row now keeps its highlighting, as a column already did.
The API accepts a row or column without `size` or `highlighted` and uses the default value.
A table that leaves out a default setting ignores its stored field, e.g. `highlighted`, when loading. Write a block migration to keep that data.
