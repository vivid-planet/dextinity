# Table Cells

Load this file when a table block should hold content other than rich text in its cells, such as images or prices, or when an existing table switches its cell block.

---

## Cell block

`createTableBlock` takes the block of every cell as `cellBlock`. Any block works. `richText` is the deprecated name of the same option — use `cellBlock` in new code.

To let editors choose the content per cell, pass a **one-of block** with `allowEmpty: false`. A new cell gets the first supported block, so put the rich text block first. Use the same `supportedBlocks` keys in API, Admin, and Site.

**API:**

```ts
const TableCellBlock = createOneOfBlock(
    {
        supportedBlocks: { text: RichTextBlock, image: DamImageBlock, price: PriceCellBlock },
        allowEmpty: false,
    },
    "TableCell",
);

export const TableBlock = createTableBlock({ cellBlock: TableCellBlock });
```

**Admin:**

```tsx
const TableCellBlock = createOneOfBlock({
    supportedBlocks: { text: RichTextBlock, image: DamImageBlock, price: PriceCellBlock },
    name: "TableCell",
    displayName: <FormattedMessage id="tableCellBlock.displayName" defaultMessage="Cell" />,
    allowEmpty: false,
});

export const TableBlock = createTableBlock({ cellBlock: TableCellBlock, name: "Table" });
```

**Site:** render each cell with `OneOfBlock` and a module-level `SupportedBlocks` map instead of the `RichTextBlock`:

```tsx
const supportedBlocks: SupportedBlocks = {
    text: (data) => <RichTextBlock data={data} />,
    image: (data) => <DamImageBlock data={data} aspectRatio="4x3" sizes="160px" />,
    price: (data) => <PriceCellBlock data={data} />,
};

export function TableCellBlock({ data }: PropsWithData<TableCellBlockData>) {
    return <OneOfBlock data={data} supportedBlocks={supportedBlocks} />;
}
```

Give an image in a cell a fixed width (e.g. `width: 160px; max-width: 100%`) and matching `sizes`. Without a width of its own, an image doesn't widen its column, and the table makes it as narrow as the other content of the column allows.

---

## How the Admin grid shows a cell

| Cell block                                   | Shown in the grid                                                   |
| -------------------------------------------- | ------------------------------------------------------------------- |
| Has a `ReadOnlyComponent` (rich text blocks) | The `ReadOnlyComponent`                                             |
| One-of block                                 | The `ReadOnlyComponent` of the active block, or its preview content |
| Any other block                              | Its `previewContent`: images as thumbnails, texts as text           |

Set `previewContent` on a custom cell block (in the override callback of `createCompositeBlock`), otherwise its cells may look empty in the grid. When the preview content isn't enough, for instance for a price that should be formatted as currency, add a `ReadOnlyComponent` by spreading the block:

```tsx
const PriceCellCompositeBlock = createCompositeBlock(
    {
        name: "PriceCell",
        displayName: <FormattedMessage id="priceCellBlock.displayName" defaultMessage="Price" />,
        blocks: {
            amount: {
                block: createCompositeBlockField<number | undefined>({
                    defaultValue: undefined,
                    AdminComponent: ({ state, updateState }) => (
                        <BlocksFinalForm<{ amount: number | undefined }>
                            onSubmit={({ amount }) => updateState(amount)}
                            initialValues={{ amount: state }}
                        >
                            <NumberField
                                name="amount"
                                label={<FormattedMessage id="priceCellBlock.amount" defaultMessage="Amount" />}
                                decimals={2}
                                fullWidth
                            />
                        </BlocksFinalForm>
                    ),
                }),
            },
        },
    },
    (block) => {
        block.previewContent = (state) => (state.amount != null ? [{ type: "text", content: String(state.amount) }] : []);
        return block;
    },
);

export const PriceCellBlock: typeof PriceCellCompositeBlock & ReadOnlyBlockRenderInterface<BlockState<typeof PriceCellCompositeBlock>> = {
    ...PriceCellCompositeBlock,
    ReadOnlyComponent: ({ state: { amount } }) => (
        <Typography>{amount != null ? <FormattedNumber value={amount} style="currency" currency="EUR" /> : "–"}</Typography>
    ),
};
```

The type annotation is needed: the spread alone doesn't tell TypeScript that the block has a `ReadOnlyComponent`.

---

## Switching an existing table to a one-of cell block

The stored cells of an existing table have the shape of the rich text block. Changing the cell block to a one-of block **needs a migration** on the table block (API only). Ask the user before creating it, as described in [migration.md](migration.md).

The migration moves each cell into the one-of as its `text` block. Use the key of the rich text block in `supportedBlocks` as `type` and `activeType`.

```ts
import { BlockMigration, type BlockMigrationInterface } from "@dextinity/cms-api";

interface From {
    rows: Array<{
        cellValues: Array<{ columnId: string; value: unknown }>;
    }>;
}

interface To {
    rows: Array<{
        cellValues: Array<{
            columnId: string;
            value: { attachedBlocks: Array<{ type: string; props: unknown }>; activeType: string };
        }>;
    }>;
}

export class WrapCellsInOneOfMigration extends BlockMigration<(from: From) => To> implements BlockMigrationInterface {
    public readonly toVersion = 1;

    protected migrate(from: From): To {
        return {
            ...from,
            rows: from.rows.map((row) => ({
                ...row,
                cellValues: row.cellValues.map((cellValue) => ({
                    ...cellValue,
                    value: { attachedBlocks: [{ type: "text", props: cellValue.value }], activeType: "text" },
                })),
            })),
        };
    }
}
```

Register it in the second argument of `createTableBlock`. Keep the table's name: `"Table"` unless the project passed another one.

```ts
export const TableBlock = createTableBlock(
    { cellBlock: TableCellBlock },
    {
        name: "Table",
        migrate: {
            version: 1,
            migrations: typeSafeBlockMigrationPipe([WrapCellsInOneOfMigration]),
        },
    },
);
```

If the table already has migrations, use the next `toVersion` and raise `version`, as for any other block. Update the table's block fixture to create one-of cells.
