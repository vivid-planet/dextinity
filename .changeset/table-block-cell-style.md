---
"@dextinity/cms-admin": minor
---

Add the `getCellStyle` option to `createTableBlock` to style the cells in the grid from their row and column settings

The function gets the values of the row and column settings of a cell and returns its `sx`.
The style is applied on top of the background of a highlighted row or column, so it keeps that background unless it sets its own.

```tsx
const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    rowSettings,
    columnSettings,
    getCellStyle: ({ rowSettings, columnSettings }) => ({
        borderTop: rowSettings.thickBorders ? 2 : undefined,
        borderLeft: columnSettings.thickBorders ? 2 : undefined,
    }),
});
```
