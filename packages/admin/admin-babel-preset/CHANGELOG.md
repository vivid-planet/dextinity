# @comet/admin-babel-preset

## 11.0.0-beta.1

No changes in this release.

## 11.0.0-beta.0

### Major Changes

- 03d2c7e: Update Babel to v8

    The preset now requires `@babel/core` v8.

    It uses the development JSX transform only when `NODE_ENV` is set to `development`. Babel 8 would otherwise enable it whenever `NODE_ENV` isn't set.

- 4d18066: Publish the package as an ES module

    The package is ESM-only now. Referencing the preset by name in a Babel config, for instance `"presets": ["@dextinity/admin-babel-preset"]` in `.babelrc.json`, keeps working.

    Loading the preset directly with `require()` needs a Node version that supports `require(esm)`, and the preset is then available as the `default` property. Use `import` instead where possible:

    ```js
    import dextinityAdminBabelPreset from "@dextinity/admin-babel-preset";
    ```

- 7c4f8db: Require Node 24.15 or newer

    Update the Node version of your project to 24.15 or newer, for example in `.nvmrc`, Dockerfiles and the CI configuration.

## 10.17.0

No changes in this release.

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

- f843a5e: Rename `@comet/admin-babel-preset` to `@dextinity/admin-babel-preset`

    Update the dependency in `package.json` and the preset name in your Babel configuration:

    ```diff
    - "presets": ["@comet/admin-babel-preset"]
    + "presets": ["@dextinity/admin-babel-preset"]
    ```

## 10.0.0-beta.0

### Major Changes

- f843a5e: Rename `@comet/admin-babel-preset` to `@dextinity/admin-babel-preset`

    Update the dependency in `package.json` and the preset name in your Babel configuration:

    ```diff
    - "presets": ["@comet/admin-babel-preset"]
    + "presets": ["@dextinity/admin-babel-preset"]
    ```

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

- 5f1566a: Make packages ESM-only

## 9.0.0-beta.6

## 9.0.0-beta.5

## 9.0.0-beta.4

## 9.0.0-beta.3

## 9.0.0-beta.2

## 9.0.0-beta.1

## 9.0.0-beta.0

### Major Changes

- 5f1566a: Make packages ESM-only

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

### Minor Changes

- 682a674: Add support for React 18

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

### Minor Changes

- 682a674: Add support for React 18

## 7.25.3

## 7.25.2

## 7.25.1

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

## 5.0.0

## 4.7.0

## 4.6.0

## 4.5.0

## 4.4.3

## 4.4.2

## 4.4.1

## 4.4.0

## 4.3.0

## 4.2.0

## 4.1.0
