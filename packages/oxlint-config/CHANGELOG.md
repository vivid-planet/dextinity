# @dextinity/oxlint-config

## 11.0.0-beta.1

### Patch Changes

- @dextinity/eslint-plugin@11.0.0-beta.1

## 11.0.0-beta.0

### Minor Changes

- 18b8c64: Add `@dextinity/oxlint-config`

    An opt-in alternative to `@dextinity/eslint-config` for projects that want to lint with [oxlint](https://oxc.rs/docs/guide/usage/linter) instead of ESLint.
    It ships the `core`, `react`, `nestjs` and `nextjs` presets, which mirror the ESLint presets.
    Rules oxlint doesn't implement natively (e.g., `@dextinity/eslint-plugin`, `simple-import-sort`, `formatjs`) run as oxlint JS plugins.
    A few rules have no oxlint equivalent and are missing, e.g., the GraphQL naming convention.
    oxlint can't lint JSON files, so keep linting them with ESLint using the `json` preset of `@dextinity/eslint-config`.
    Type-aware rules require `oxlint-tsgolint` and a tsconfig without `baseUrl` whose `include` stays inside `rootDir`.
    `@dextinity/eslint-config` stays fully supported.

    **Example**

    ```ts
    // oxlint.config.ts
    import reactConfig from "@dextinity/oxlint-config/react.js";
    import { defineConfig } from "oxlint";

    export default defineConfig({
        extends: [reactConfig],
        plugins: reactConfig.plugins,
        ignorePatterns: ["lib/**"],
    });
    ```

    Formatting isn't part of oxlint. Run Prettier separately, e.g., `prettier --check "src/**/*.{ts,tsx}"`.

### Patch Changes

- Updated dependencies [74914a3]
- Updated dependencies [18b8c64]
- Updated dependencies [1cbbe7d]
- Updated dependencies [f24d20a]
- Updated dependencies [838f076]
- Updated dependencies [7c4f8db]
    - @dextinity/eslint-plugin@11.0.0-beta.0
