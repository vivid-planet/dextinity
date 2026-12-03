---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Add the setting `visibilitySetting` to hide rows and columns of a table block

Add it to the row or column settings of a table in the API and the admin.
It is not part of the default settings, so existing tables do not change.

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

The public site does not get a hidden row or column: the API outputs it, and the cells of a hidden row or column, only with `includeInvisibleContent`, as for hidden blocks in a blocks block.
The block index marks these cells as invisible, so the search texts and the dependencies treat them like hidden blocks.
The admin preview of the visible content and the extracted texts, e.g. for SEO, also leave them out.
`createTableBlock` of the API throws an error if the key `visible` has a setting other than `visibilitySetting`, because only this setting hides content.
