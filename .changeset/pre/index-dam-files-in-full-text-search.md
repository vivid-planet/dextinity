---
"@dextinity/cms-api": minor
---

Find DAM files in the full text search

The search finds DAM files by their file name, title and alt text. A migration adds the `fullText` column to `DamFile` and fills it for the existing files.

`@EntityInfo` with `sql` now also accepts `fullText`, the name of the `tsvector` column to search.
