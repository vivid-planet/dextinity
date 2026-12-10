---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add the setting `visibilitySetting` to hide rows and columns of a table block

Spread it into the row or column settings of a table, in the API and in the admin.
The API outputs a hidden row or column, and the cells in it, only with `includeInvisibleContent`, so the site does not get hidden content and does not have to filter it.

```ts
const TableBlock = createTableBlock(
    {
        cellBlock: RichTextBlock,
        rowSettings: createTableSettings({ ...highlightSetting, ...visibilitySetting }),
        columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...visibilitySetting }),
    },
    "Table",
);
```
