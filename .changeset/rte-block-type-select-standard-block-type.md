---
"@dextinity/admin-rte": patch
---

Show the `standardBlockType` in the block type select for unstyled blocks

Previously, the select showed no value and MUI logged an "out-of-range value `unstyled`" warning when `unstyled` wasn't a supported block type, e.g., for a new, empty editor that only supports headings.
