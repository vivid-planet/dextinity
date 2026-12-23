---
"@dextinity/cms-api": minor
---

Reject requests of users whose email address isn't verified

Many identity providers let a user enter any email address without verifying it, and access control often grants permissions by email, for instance to an allowlist of admin addresses. `DextinityAuthGuard` now rejects a request when the user's new optional `emailVerified` is `false`. The JWT auth service sets it from the `email_verified` claim when it builds the user from the JWT.

A user without `emailVerified` is accepted as before. To reject unverified addresses from your User Service or from `convertJwtToUser`, set `emailVerified` there.

Users whose address your identity provider reports as unverified can't use the application until they verify it. Before updating, check in your identity provider whether active users of the application have an unverified address.
