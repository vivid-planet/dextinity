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

Reserved keys: `id` and `cellValues` (a type error, and `createTableBlock` throws), and `size`, `highlighted` and `visible`, which only `columnWidthSetting`, `highlightSetting` and `visibilitySetting` may use (`createTableBlock` throws for another setting under these keys).

The `defaultValue` of a `select` or `multiSelect` must be one of its `options` (a type error, and `createTableBlock` throws).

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

**Admin:** each setting and option has a `label`; `icon` is optional. The `label` and `icon` of a checkbox can be a function of `{ isChecked, target }` (`target` is `"row"` or `"column"`) to show it as an action, like "Highlight row" / "Remove highlighting".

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
    rowSettings: highlightSetting,
    columnSettings,
    getCellStyle: ({ column }) => ({
        borderLeft: column.thickBorders ? 2 : undefined,
        borderRight: column.thickBorders ? 2 : undefined,
    }),
});
```

Add `getCellStyle` when a setting should be visible in the grid. It needs `rowSettings` and `columnSettings`, also when one of them is only a default setting (here `rowSettings: highlightSetting`). It gets the values of the cell's `row` and `column`, typed from the declared settings, and returns the `sx` of the cell, applied on top of the background that `highlightSetting` gives highlighted rows and columns. To declare it as a separate function, type its argument as `TableCellSettingsValues<typeof rowSettings, typeof columnSettings>`.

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
rowSettings: createTableSettings({ ...highlightSetting, ...thickBordersSetting }),
columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...thickBordersSetting }),
```

Import them from `@dextinity/cms-api` in the API and from `@dextinity/cms-admin` in the Admin. Leave a default setting out to drop it, or to replace it with an own setting under another key (e.g. a `highlight` select instead of `highlightSetting`).

---

## Hiding rows and columns

`visibilitySetting` (field `visible`, `checkbox`, default `true`) lets editors hide a row or column. It is **not** a default setting: spread it into the `rowSettings` and/or `columnSettings` of each table that needs it, in API and Admin.

```ts
rowSettings: createTableSettings({ ...highlightSetting, ...visibilitySetting }),
columnSettings: createTableSettings({ ...columnWidthSetting, ...highlightSetting, ...visibilitySetting }),
```

- **Always spread the exported `visibilitySetting`.** The library finds it by the key `visible`. A checkbox under another key hides nothing.
- **Admin:** the menus show "Hide row" / "Hide column". The grid shows hidden cells with stripes and less contrast and an icon in the row actions and the column header. `getCellStyle` is not necessary.
- **API:** the output contains no hidden row, no hidden column and no cell of a hidden column. Only authenticated requests that ask for invisible content (`includeInvisibleContent`), e.g. the admin preview, get them, as for hidden blocks in a blocks block. The block index marks their cells invisible, so search texts leave them out. Extracted texts (e.g. SEO) leave them out.
- **Site:** do **not** filter or read `visible`. Hidden data never arrives, so render the rows and columns as they are. If the site uses the first row or column as the header, it uses the first visible one. Render nothing when no row or no column arrives.
- **Fixture:** set `visible` on each row and column. Hide one row and one column with a recognizable text, so that you can check that the site does not get them.

Limits: the hidden content stays in the database and is visible in the admin. DAM files in hidden cells stay normal DAM files that anyone with the URL can open. Translation keeps the hidden cells. A copied row has empty cells for hidden columns, and a copied column has empty cells for hidden rows. Removing `visibilitySetting` from a table makes all hidden rows and columns public (see below).

---

## Stored data and migrations

The values are stored flat on the row or column (`{ id, highlighted, thickBorders, cellValues }`). Loading or pasting fills in the `defaultValue` for a missing or invalid value and drops undeclared fields. So adding a setting, adding an option, or removing either **needs no migration**, except for `visibilitySetting`. Removing a `select` option resets the rows and columns that used it to the default, and a `multiSelect` drops only the removed option; add a block migration only if their value should map to another option.

The same applies to the default settings: a table that leaves out or replaces `columnWidthSetting` or `highlightSetting` ignores the stored `size` or `highlighted` when loading, and drops it on the next save. If the editors' choices should be kept, add a block migration that maps the old field to the new setting (e.g. `highlighted: true` → `highlight: "subtle"`), and update the site, which reads the field from the generated block data.

**Removing `visibilitySetting` publishes hidden content.** The stored `visible` is dropped on load, so the API outputs every row and column that editors hid, without a save. Before you remove the setting, delete the hidden rows and columns or write a block migration that deletes them.

Update the table's block fixture: type its rows and columns with `TableSettingsValues<typeof rowSettings>` and `TableSettingsValues<typeof columnSettings>` from `@dextinity/cms-api` (export the settings from the block file), and let a few rows or columns set non-default values so the effect is visible.
