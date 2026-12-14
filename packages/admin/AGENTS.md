# Admin Packages

This directory contains all admin-related packages for the Dextinity framework.

## Packages

| Package                         | Description                                                          |
| ------------------------------- | -------------------------------------------------------------------- |
| `@dextinity/admin`              | Core admin components and framework (React, MUI, Apollo, Final Form) |
| `@dextinity/admin-babel-preset` | Shared Babel preset for transpiling admin packages                   |
| `@dextinity/admin-date-time`    | Date/time picker form field components                               |
| `@dextinity/admin-icons`        | SVG icon library as React components                                 |
| `@dextinity/admin-rte`          | Rich text editor component (Draft.js-based)                          |
| `@dextinity/cms-admin`          | Admin UI for CMS features (pages, blocks, content management)        |
| `@dextinity/brevo-admin`        | Admin UI for Brevo email/marketing integration                       |

## Storybook

There are two Storybook instances relevant to admin packages:

### `@dextinity/admin` Storybook (package-level)

Located in `admin/.storybook/`. Contains stories specific to the core admin package.

- Stories are located in `admin/src/**/__stories__/*.stories.tsx` and `admin/src/**/*.mdx`
- A story lives in a `__stories__` folder next to its component: `<Name>.stories.tsx` for the consumer docs (titled `Docs/...`), with an optional `<Name>.mdx` page beside it
- Development, testing and debugging stories go into `<Name>.dev.stories.tsx` with `tags: ["development", "!autodocs", "!manifest"]`. The sidebar hides them by default (select the `development` tag in the tag filter to show them) and marks them with a "Dev" badge
- Guides that cover more than one component live in `admin/src/docs/`
- The preview applies the theme, router (with an optional `stack` parameter), intl and Apollo (mocked with MSW, see `.storybook/mocks/`) globally, so stories don't add their own
- Runs on port **26646**

```bash
# From packages/admin/admin/
pnpm run storybook

# Build static storybook
pnpm run build-storybook
```

### Root Storybook (repo-level)

Located in `storybook/` at the repo root. Composes the package storybooks (`@dextinity/admin`, `@dextinity/cms-admin`, `@dextinity/mail-react`, `@dextinity/ui`) and hosts the stories of `@dextinity/admin-rte`, `@dextinity/admin-date-time` and `@dextinity/admin-icons`, which have no storybook of their own. Stories of `@dextinity/admin` belong in the package storybook, not here.

- Runs on port **26638**

```bash
# From storybook/
pnpm run storybook
```

## Tests

All packages use **Vitest** as the test framework.

### Which packages have tests

| Package                | Test Environment | Setup File      |
| ---------------------- | ---------------- | --------------- |
| `@dextinity/admin`     | jsdom            | vitest.setup.ts |
| `@dextinity/admin-rte` | jsdom            | —               |
| `@dextinity/cms-admin` | jsdom            | —               |

The remaining packages (`admin-babel-preset`, `admin-date-time`, `admin-icons`, `brevo-admin`) do not have tests.

### Running tests

```bash
# Run tests for a single package (from package directory)
pnpm run test

# Run tests in watch mode
pnpm run test:watch

# Run tests from the repo root
pnpm --filter @dextinity/admin run test
pnpm --filter @dextinity/admin-rte run test
pnpm --filter @dextinity/cms-admin run test
```

### Test conventions

- Test files are co-located with source code, typically in the same directory or a `__tests__/` subdirectory
- File naming: `*.test.ts(x)` or `*.spec.ts(x)`
- Packages testing React components (`admin`, `admin-rte`, `cms-admin`) use the `jsdom` environment and `@testing-library/react`
