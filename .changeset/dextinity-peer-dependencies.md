---
"@dextinity/admin": major
"@dextinity/admin-date-time": major
"@dextinity/admin-rte": major
"@dextinity/brevo-admin": major
"@dextinity/brevo-api": major
"@dextinity/cms-admin": major
"@dextinity/site-nextjs": major
---

Require the `@dextinity/*` packages they build on as peer dependencies

The packages no longer install other `@dextinity/*` packages as their own dependencies, so a project always uses a single version of each package. Install the following packages in your project if you use the package that requires them:

| Package                      | Requires                                                             |
| ---------------------------- | -------------------------------------------------------------------- |
| `@dextinity/admin`           | `@dextinity/admin-icons`                                             |
| `@dextinity/admin-date-time` | `@dextinity/admin`, `@dextinity/admin-icons`                         |
| `@dextinity/admin-rte`       | `@dextinity/admin`, `@dextinity/admin-icons`                         |
| `@dextinity/cms-admin`       | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/admin-rte` |
| `@dextinity/brevo-admin`     | `@dextinity/admin`, `@dextinity/admin-icons`, `@dextinity/cms-admin` |
| `@dextinity/brevo-api`       | `@dextinity/cms-api`                                                 |
| `@dextinity/site-nextjs`     | `@dextinity/site-react`                                              |

See the [migration guide](https://cms-docs.dextinity.com/docs/migration-guide/migration-from-v10-to-v11) for the required changes.
