---
"@dextinity/cms-admin": patch
---

Fix the MUI X error logged when opening a user's permissions

The grid of assigned permissions paginates on the client, but passed `rowCount`, which MUI X only allows for server-side pagination.
