---
"@dextinity/cms-api": patch
---

Load page tree nodes requested at the same time with a single query

`PageTreeReadApi.getNode` now combines concurrent calls into one database query. This removes the N+1 queries when transforming blocks with many internal links, for instance a footer with a list of links, without having to call `preloadNodes` first.
