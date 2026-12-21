---
"@dextinity/cms-api": patch
---

Find entities whose scope has fewer dimensions than the content scope in the full text search

For example, a DAM file scoped by `{ domain: "main" }` is now found when searching in `{ domain: "main", language: "en" }`.
