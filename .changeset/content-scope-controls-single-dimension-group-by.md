---
"@dextinity/cms-admin": patch
---

Don't warn about an ignored `groupBy` in `ContentScopeControls` when the content scope has only one dimension

`ContentScopeControls` now applies its default `groupBy` (the first dimension) only to scopes with more than one dimension. The warning still appears when `groupBy` is set explicitly for a single-dimension scope.
