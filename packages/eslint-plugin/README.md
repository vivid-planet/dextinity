# @dextinity/eslint-plugin

ESLint rules for Dextinity projects. The rules also work as an Oxlint JS plugin.

The presets of `@dextinity/eslint-config` and `@dextinity/oxlint-config` enable the rules, so most projects don't need to install this package directly.

## Rules

<!-- begin auto-generated rules list -->

🔧 Automatically fixable by the [`--fix` CLI option](https://eslint.org/docs/user-guide/command-line-interface#--fix).\
⚙️ Has configuration options.

| Name                                                                                                                                                        | Description                                                                                            | 🔧  | ⚙️  |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- | :-- | :-- |
| [no-false-prop-default](https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-false-prop-default.md)                     | Disallow defaulting a destructured prop of a component to `false`                                      |     |     |
| [no-next-public-env](https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-next-public-env.md)                           | Disallow reading `NEXT_PUBLIC_*` environment variables                                                 |     |     |
| [no-other-module-relative-import](https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-other-module-relative-import.md) | Require the source root alias instead of a relative path when importing from another module            | 🔧  | ⚙️  |
| [no-private-sibling-import](https://github.com/vivid-planet/dextinity/blob/main/packages/eslint-plugin/docs/rules/no-private-sibling-import.md)             | Allow a private sibling file (`Foo.gql.ts`, `Foo.sc.ts`) to be imported only by the file it belongs to |     | ⚙️  |

<!-- end auto-generated rules list -->

## Usage

The plugin registers under the `@dextinity` namespace:

```js
import dextinityPlugin from "@dextinity/eslint-plugin";

export default [
    {
        plugins: { "@dextinity": dextinityPlugin },
        rules: {
            "@dextinity/no-private-sibling-import": "error",
        },
    },
];
```
