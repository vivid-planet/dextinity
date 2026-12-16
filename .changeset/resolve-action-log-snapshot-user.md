---
"@dextinity/cms-api": minor
"@dextinity/cms-admin": minor
---

Resolve the user that an action log entry's snapshot refers to in the API

When the snapshot of an entry has a `userId`, for instance the snapshot of a `UserPermission`, the new `snapshotUser` field returns that user. It loads the users of a page of entries together, with `findUsersByIds` of the `UserService` when it's implemented.

`ActionLogsGrid` and `GlobalActionLogPage` show the name of this user below the entity's name, instead of the entity's ID.
