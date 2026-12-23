---
"@dextinity/cms-api": patch
"@dextinity/cms-admin": patch
---

Treat `null` and `undefined` content scope dimensions as the same value in every scope comparison

The permission check already did this. Other comparisons, for example in the DAM, the page tree, and the content scope select, considered `{ domain: "main", language: null }` and `{ domain: "main", language: undefined }` different scopes. A missing dimension still differs from a `null` one.
