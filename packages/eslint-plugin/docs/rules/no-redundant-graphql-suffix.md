# @dextinity/no-redundant-graphql-suffix

📝 Disallow GraphQL operation and fragment names that end with their own kind.

<!-- end auto-generated rule header -->

GraphQL Codegen adds the kind of an operation or fragment to the name of the generated type. If the name already ends with the kind, the type has it twice, for example `GQLProductsQueryQuery` or `GQLProductFragmentFragment`.

The rule checks `gql` templates.

## Examples

Code that fails:

```ts
gql`
    query ProductsQuery {
        products {
            ...ProductFragment
        }
    }
    fragment ProductFragment on Product {
        id
    }
`;
```

Code that passes:

```ts
gql`
    query Products {
        products {
            ...Product
        }
    }
    fragment Product on Product {
        id
    }
`;
```

## Presets

Enabled as `error` in the `react` and `nextjs` presets of `@dextinity/oxlint-config`. The presets of `@dextinity/eslint-config` use `@graphql-eslint/naming-convention` instead, which oxlint can't run.
