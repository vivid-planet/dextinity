---
"@dextinity/eslint-plugin": patch
---

Allow spec and test files to import the private siblings of the file they test in `no-private-sibling-import`

`X.spec.tsx` and `X.test.tsx` may now import `./X.gql` and `./X.sc`. Importing the private sibling of another file, e.g. `./Y.gql`, is still reported.
