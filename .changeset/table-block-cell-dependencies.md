---
"@dextinity/cms-admin": patch
---

Highlight the table cell that has the dependency when you open a table from a dependency list

When you give a custom block in the `richText` option of `createTableBlock`, the table block now also uses the `dependencies`, `replaceDependenciesInOutput` and `isValid` methods of this block. Thus, the DAM files and other dependencies in its cells are copied when you copy a page to a different scope, and invalid content in a cell marks the table as invalid.
