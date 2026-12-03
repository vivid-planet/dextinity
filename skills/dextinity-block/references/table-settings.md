# Table Row and Column Settings

Load this file when the rows or columns of a table block need options that editors set, such as thick borders, a highlight style, or badges, when editors should hide rows or columns, or when a table should drop or replace its column width or highlighting.

---

## Declaring settings

Declare the settings with `createTableSettings` and pass them to `createTableBlock` as `rowSettings` and/or `columnSettings`, in API and Admin with the **same keys, options and `defaultValue`s**.

| Type          | Value              | Admin menu                          |
| ------------- | ------------------ | ----------------------------------- |
| `checkbox`    | `boolean`          | Menu item with a checkmark          |
| `select`      | One of `options`   | Submenu, the current option checked |
| `multiSelect` | Array of `options` | Submenu with checkable options      |

Reserved keys: `id`, `cellValues`. Declaring one is a type error, and the API throws.

**API:** options are strings.

```ts
const columnSettings = createTableSettings({
    ...columnWidthSetting,
    ...highlightSetting,
    thickBorders: { type: "checkbox", defaultValue: false },
    hiddenBelow: { type: "select", options: ["never", "tablet", "desktop"], defaultValue: "never" },
});

export const TableBlock = createTableBlock({ cellBlock: RichTextBlock, columnSettings }, "Table");
```

**Admin:** each setting and option has a `label`; `icon` is optional.

```tsx
const columnSettings = createTableSettings({
    ...columnWidthSetting,
    ...highlightSetting,
    thickBorders: {
        type: "checkbox",
        label: <FormattedMessage id="tableBlock.thickBorders" defaultMessage="Thick borders" />,
        defaultValue: false,
    },
    hiddenBelow: {
        type: "select",
        label: <FormattedMessage id="tableBlock.hiddenBelow" defaultMessage="Hidden below" />,
        options: [
            { value: "never", label: <FormattedMessage id="tableBlock.hiddenBelow.never" defaultMessage="Never" /> },
            { value: "tablet", label: <FormattedMessage id="tableBlock.hiddenBelow.tablet" defaultMessage="Tablet" /> },
            { value: "desktop", label: <FormattedMessage id="tableBlock.hiddenBelow.desktop" defaultMessage="Desktop" /> },
        ],
        defaultValue: "never",
    },
});

export const TableBlock = createTableBlock({
    cellBlock: RichTextBlock,
    columnSettings,
    getCellStyle: ({ columnSettings }) => ({
        borderLeft: columnSettings.thickBorders === true ? 2 : undefined,
        borderRight: columnSettings.thickBorders === true ? 2 : undefined,
    }),
});
```

Add `getCellStyle` when a setting should be visible in the grid. It returns the `sx` of a cell and is applied on top of the background that `highlightSetting` gives highlighted rows and columns. The admin values are `unknown`: compare explicitly (`=== true`, `=== "prominent"`).

**Site:** the settings are fields of the rows and columns in the generated block data (`row.thickBorders`, `column.hiddenBelow`). Apply them where the table renders a cell, like `highlighted`, with a modifier class from the SCSS module.

---

## Default settings

API and Admin export two default settings:

| Setting              | Stored as     | Type                                                                         | Admin behavior                               |
| -------------------- | ------------- | ---------------------------------------------------------------------------- | -------------------------------------------- |
| `columnWidthSetting` | `size`        | `select`: `extraSmall`, `small`, `standard` (default), `large`, `extraLarge` | Sets the width of the column in the grid     |
| `highlightSetting`   | `highlighted` | `checkbox`, default `false`                                                  | Grey background of the row or column in grid |

Without own `columnSettings` a table uses `{ ...columnWidthSetting, ...highlightSetting }`, without own `rowSettings` it uses `highlightSetting`. **Passing own settings replaces these defaults**, so spread the defaults to keep them:

```ts
rowSettings: createTableSettings({ ...highlightSetting, ...thickBordersSettings }),
columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...thickBordersSettings }),
```

Import them from `@dextinity/cms-api` in the API and from `@dextinity/cms-admin` in the Admin. Leave a default setting out to drop it, or to replace it with an own setting (e.g. a `highlight` select instead of `highlightSetting`).

---

## Hiding rows and columns

`visibilitySetting` (field `visible` when spread, `checkbox`, default `true`) lets editors hide a row or column. It is **not** a default setting: spread it into the `rowSettings` and/or `columnSettings` of each table that needs it, in API and Admin.

```ts
rowSettings: createTableSettings({ ...highlightSetting, ...visibilitySetting }),
columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...visibilitySetting }),
```

- **Always use the exported `visibilitySetting`.** The library finds it by object identity, also under another key. An own checkbox hides nothing. The API `createTableBlock` throws an error if the key `visible` has a setting other than `visibilitySetting`.
- **Admin:** the menus show "Hide row" / "Hide column". The grid shows hidden cells with stripes and less contrast and shows an icon in the row actions and the column header. No `getCellStyle` is necessary.
- **API guarantee:** the output contains no hidden row, no hidden column and no cell of a hidden column. Only authenticated admin requests, e.g. for the preview (`includeInvisibleContent`), get them, as for hidden blocks in a blocks block. The block index marks their cells invisible, so search texts leave them out. Extracted texts (e.g. SEO) leave them out.
- **Site:** do **not** filter or read `visible`. Hidden data never arrives, so render the rows and columns as they are. If the site uses the first row or column as the header, it uses the first visible one. Render nothing when no row or no column arrives.
- **Fixture:** set `visible` on each row and column. Hide one row with a recognizable text, so that you can check that the site does not get it.

Limits: the hidden content stays in the database and is visible in the admin. DAM files in hidden cells stay normal DAM files that anyone with the URL can open. Translation and dependencies keep the hidden cells. A copied row has empty cells for hidden columns, and a copied column has empty cells for hidden rows.

---

## Stored data and migrations

The values are stored flat on the row or column (`{ id, highlighted, thickBorders, cellValues }`). Loading fills in the `defaultValue` for a missing or invalid value and drops undeclared fields. So adding a setting, adding an option, or removing either **needs no migration**. Removing an option resets the rows and columns that used it to the default; add a block migration only if their value should map to another option.

The same applies to the default settings: a table that leaves out or replaces `columnWidthSetting` or `highlightSetting` ignores the stored `size` or `highlighted` when loading, and drops it on the next save. If the editors' choices should be kept, add a block migration that maps the old field to the new setting (e.g. `highlighted: true` → `highlight: "subtle"`), and update the site, which reads the field from the generated block data.

Update the table's block fixture: its hand-written row and column types get the new fields, and a few rows or columns should set non-default values so the effect is visible.
