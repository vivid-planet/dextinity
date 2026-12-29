---
"@dextinity/eslint-plugin": minor
---

Add `no-redundant-graphql-suffix` rule

The rule reports GraphQL operations and fragments in `gql` templates whose name ends with their own kind, for example `ProductsQuery`. GraphQL Codegen adds the kind to the generated type, so the type would be called `GQLProductsQueryQuery`.

The rule works with ESLint and as an oxlint JS plugin.
