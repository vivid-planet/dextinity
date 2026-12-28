---
"@dextinity/cms-admin": patch
---

Prevent the user page from refetching the user's basic data in a loop

The `UserPage` query now selects the user's `id`, so Apollo Client can normalize the user and merge it with the same user from the other queries on the page.
