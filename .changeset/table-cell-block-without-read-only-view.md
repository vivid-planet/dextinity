---
"@dextinity/cms-admin": minor
---

Allow table cell blocks without a read-only view

The block passed to `createTableBlock` no longer needs a `ReadOnlyComponent`. A block without one shows its preview content in the table grid: images as thumbnails and texts as text, like in the block list.

A block that sets `definesOwnPadding`, such as a one-of, is edited on a paper in the table's cell editor, as in a block form.
