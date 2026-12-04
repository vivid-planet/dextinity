---
"@dextinity/cms-admin": minor
---

Support any block in the cells of `createTableBlock`

The cell block no longer needs a `ReadOnlyComponent`. A block without one shows its preview content in the table grid: its images as a thumbnail and its texts.

A block that sets `definesOwnPadding`, such as a one-of block, is edited on a paper in the cell editor, as in a block form.
When an editor selects a block inside a cell in the site preview, for example the active block of a one-of block, the table opens this cell.
