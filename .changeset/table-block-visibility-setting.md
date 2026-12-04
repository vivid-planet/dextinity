---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add the setting `visibilitySetting` to hide rows and columns of a table block

Spread it into the row or column settings of a table, in the API and in the admin.
It is not a default setting, so existing tables do not change.

```ts
// API
const TableBlock = createTableBlock(
    {
        cellBlock: RichTextBlock,
        rowSettings: createTableSettings({ ...highlightSetting, ...visibilitySetting }),
        columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...visibilitySetting }),
    },
    "Table",
);
```

Use the `visibilitySetting` of `@dextinity/cms-admin` in the admin in the same way.
The menu of a row or column then shows "Hide row" or "Hide column".
The grid shows the cells of a hidden row or column with stripes and less contrast, and an icon in the row actions or the column header.

The API outputs a hidden row or column, and the cells in it, only with `includeInvisibleContent`, as it does for the hidden blocks of a blocks block.
So the site does not get hidden content and does not have to filter it.
The block index marks these cells as invisible, and the admin leaves them out of the preview of the visible content and out of the extracted texts, e.g. for SEO.
The key `visible` is reserved for `visibilitySetting`: `createTableBlock` throws an error if a setting under this key is not the exported `visibilitySetting`.
