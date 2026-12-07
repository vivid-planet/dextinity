---
"@dextinity/admin": patch
---

Stop passing `key` to `renderTableRow` of `Table`

`Table` now sets the key of each row itself. Spreading the props into a row component, as the default row does, made React warn that `key` must not be spread into JSX.
