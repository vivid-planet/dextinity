# @comet/eslint-plugin

## 11.0.0-beta.1

No changes in this release.

## 11.0.0-beta.0

### Major Changes

- 74914a3: Convert to an ESM-only package

    The package now has `"type": "module"` and an `exports` map. It can no longer be loaded with `require()`, and private files can no longer be imported via `@dextinity/eslint-plugin/lib/...`.

    If you use the plugin through `@dextinity/eslint-config` or `@dextinity/oxlint-config`, no changes are required.

    If you use the plugin directly, import it as an ES module:

    ```js
    // eslint.config.mjs
    import dextinityPlugin from "@dextinity/eslint-plugin";

    export default [
        {
            plugins: { "@dextinity": dextinityPlugin },
            rules: { "@dextinity/no-private-sibling-import": "error" },
        },
    ];
    ```

- 7c4f8db: Require Node 24.15 or newer

    Update the Node version of your project to 24.15 or newer, for example in `.nvmrc`, Dockerfiles and the CI configuration.

### Minor Changes

- 18b8c64: Add `no-next-public-env` rule

    The rule reports reading `process.env.NEXT_PUBLIC_*` variables. Next.js inlines them at build time, so they can't differ between environments. Use site configs or a custom provider instead.

    The rule works with ESLint and as an oxlint JS plugin. The `nextjs` preset of `@dextinity/oxlint-config` enables it.

### Patch Changes

- 1cbbe7d: Add documentation for all rules

    Each rule now has `meta.docs` with a description and a link to its documentation, so editors show the link next to a reported problem.

- f24d20a: Fall back to the default for each missing option of the `no-other-module-relative-import` rule

    Previously, passing only `sourceRoot` or only `sourceRootAlias` left the other option `undefined` instead of using its default (`./src` / `@src`).

- 838f076: Allow spec and test files to import the private siblings of the file they test in `no-private-sibling-import`

    `X.spec.tsx` and `X.test.tsx` may now import `./X.gql` and `./X.sc`. Importing the private sibling of another file, e.g. `./Y.gql`, is still reported.

## 10.17.0

### Patch Changes

- 838f076: Allow spec and test files to import the private siblings of the file they test in `no-private-sibling-import`

    `X.spec.tsx` and `X.test.tsx` may now import `./X.gql` and `./X.sc`. Importing the private sibling of another file, e.g. `./Y.gql`, is still reported.

## 10.16.0

No changes in this release.

## 10.15.0

No changes in this release.

## 10.14.0

No changes in this release.

## 10.13.1

## 10.13.0

## 10.12.0

## 10.11.0

### Patch Changes

- 75ebfd4: Require Node.js 22.12.0 or later

    `@dextinity/cms-api` is a CommonJS package that loads dependencies which are only available as ES modules, for instance `content-disposition`.
    Node.js supports loading ES modules with `require()` without a flag only from version 22.12.0.
    On older versions, the API fails at startup with `ERR_REQUIRE_ESM`.
    The other packages require the same version, so that all packages have the same Node.js minimum.
    For `@dextinity/site-react` and `@dextinity/site-nextjs`, this drops support for Node.js 18 and 20, which no longer receive security updates.

## 10.10.0

## 10.9.1

## 10.9.0

## 10.8.0

## 10.7.0

## 10.6.0

## 10.5.1

## 10.5.0

## 10.4.0

## 10.3.0

## 10.2.0

## 10.1.0

## 10.0.1

## 10.0.0

### Major Changes

- f843a5e: Rename `@comet/eslint-plugin` to `@dextinity/eslint-plugin`

    Update the dependency in `package.json`.

    **Breaking changes**
    - Register the plugin under the `@dextinity` namespace instead of `@comet`. Rule names change accordingly, for instance, `@comet/no-private-sibling-import` -> `@dextinity/no-private-sibling-import`

## 10.0.0-beta.0

### Major Changes

- f843a5e: Rename `@comet/eslint-plugin` to `@dextinity/eslint-plugin`

    Update the dependency in `package.json`.

    **Breaking changes**
    - Register the plugin under the `@dextinity` namespace instead of `@comet`. Rule names change accordingly, for instance, `@comet/no-private-sibling-import` -> `@dextinity/no-private-sibling-import`

## 9.5.0

## 9.4.0

## 9.3.0

## 9.2.2

## 9.2.1

## 9.2.0

## 9.1.1

## 9.1.0

## 9.0.1

## 9.0.0

### Major Changes

- db6b83a: Prevent lib imports from `@comet/` packages

    Use `no-restricted-imports` to prevent importing private files from `@comet/*/lib`. For example, the following import would be forbidden:

    ```ts
    import { something } from "@comet/admin/lib/some/private/file";
    ```

## 9.0.0-beta.6

## 9.0.0-beta.5

## 9.0.0-beta.4

## 9.0.0-beta.3

## 9.0.0-beta.2

## 9.0.0-beta.1

## 9.0.0-beta.0

### Major Changes

- db6b83a: Prevent lib imports from `@comet/` packages

    Use `no-restricted-imports` to prevent importing private files from `@comet/*/lib`. For example, the following import would be forbidden:

    ```ts
    import { something } from "@comet/admin/lib/some/private/file";
    ```

## 8.20.0

## 8.19.0

## 8.18.0

## 8.17.1

## 8.17.0

## 8.16.0

## 8.15.0

## 8.14.0

## 8.13.0

## 8.12.0

## 8.11.1

## 8.11.0

## 8.10.0

## 8.9.0

## 8.8.0

## 8.7.1

## 8.7.0

## 8.6.0

## 8.5.2

## 8.5.1

## 8.5.0

## 8.4.2

## 8.4.1

## 8.4.0

## 8.3.0

## 8.2.0

## 8.1.1

## 8.1.0

## 8.0.0

### Major Changes

- f904b71: Require Node v22

    The minimum required Node version is now v22.0.0.
    See the migration guide for instructions on how to upgrade your project.

## 8.0.0-beta.6

## 8.0.0-beta.5

## 8.0.0-beta.4

## 8.0.0-beta.3

## 8.0.0-beta.2

### Major Changes

- f904b71: Require Node v22

    The minimum required Node version is now v22.0.0.
    See the migration guide for instructions on how to upgrade your project.

## 8.0.0-beta.1

## 8.0.0-beta.0

## 7.25.3

## 7.25.2

## 7.25.1

### Patch Changes

- 85e80218f: Support dot separated imports in no-private-sibling-import rule

    This allows, for example, importing from MyBlock.loader.gql.ts in MyBlock.loader.ts

## 7.25.0

## 7.24.0

## 7.23.0

## 7.22.0

## 7.21.1

## 7.21.0

## 7.20.0

## 7.19.0

## 7.18.0

## 7.17.0

## 7.16.0

## 7.15.0

## 7.14.0

## 7.13.0

## 7.12.0

## 7.11.0

## 7.10.0

## 7.9.0

## 7.8.0

## 7.7.0

## 7.6.0

## 7.5.0

## 7.4.2

## 7.4.1

## 7.4.0

## 7.3.2

## 7.3.1

## 7.3.0

## 7.2.1

## 7.2.0

## 7.1.0

## 7.0.0

## 7.0.0-beta.6

## 7.0.0-beta.5

## 7.0.0-beta.4

## 7.0.0-beta.3

## 7.0.0-beta.2

## 7.0.0-beta.1

## 7.0.0-beta.0

## 6.17.1

## 6.17.0

## 6.16.0

## 6.15.1

## 6.15.0

## 6.14.1

## 6.14.0

## 6.13.0

## 6.12.0

## 6.11.0

## 6.10.0

## 6.9.0

## 6.8.0

## 6.7.0

## 6.6.2

## 6.6.1

## 6.6.0

## 6.5.0

## 6.4.0

## 6.3.0

## 6.2.1

## 6.2.0

## 6.1.0

## 6.0.0

## 5.6.0

## 5.5.0

## 5.4.0

## 5.3.0

## 5.2.0

## 5.1.0

### Minor Changes

- ec0582e6: Add new ESLint rule to enforce absolute imports when importing from other modules

    For instance, an import `import { AThingInModuleA } from "../moduleA/AThingInModuleA"` in module `B` needs to be imported as `import { AThingInModuleA } from "@src/moduleA/AThingInModuleA"`.
    The default source root `"./src"` and alias `"@src"` can be changed via the rule's `sourceRoot` and `sourceRootAlias` options.
    This rule will be enforced by `@comet/eslint-config` in the next major release.

## 5.0.0
