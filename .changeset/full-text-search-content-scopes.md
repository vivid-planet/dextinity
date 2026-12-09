---
"@dextinity/cms-api": major
---

Only find entities in `myFullTextSearch` in the content scopes the user has the required permission for

Before, a user who had the `pageTree` permission only for one domain also found the pages of other domains. The `scope` argument only filters the results. Entities without a scope, such as products, are found in every scope when the user has their permission in any scope.
